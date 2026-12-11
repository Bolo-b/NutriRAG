#!/usr/bin/env node
// Verificador local de la Parte 2: base de datos, seguridad y contratos.
// No sustituye una prueba contra el proyecto de Supabase: revisa de forma
// determinista que las migraciones versionadas contengan las garantías
// documentadas y que los entregables existan y coincidan con las firmas SQL.
//
// Uso: node docs/testing/verificar_parte2.mjs

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..', '..');
const MIGRATIONS_DIR = join(ROOT, 'supabase', 'migrations');

const RPC_FUNCTIONS = [
  'create_food_log',
  'update_food_log',
  'create_invitation',
  'redeem_invitation',
  'set_active_plan',
  'create_support_ticket',
  'create_patient_report',
  'admin_platform_stats',
  'match_documents',
];

// Funciones que la migración 0009 debe endurecer y los roles que conservan EXECUTE.
const HARDENED_FUNCTIONS = [
  { name: 'are_linked', grants: 'authenticated, service_role' },
  { name: 'current_app_role', grants: 'authenticated, service_role' },
  { name: 'create_invitation', grants: 'authenticated, service_role' },
  { name: 'redeem_invitation', grants: 'authenticated, service_role' },
  { name: 'create_food_log', grants: 'authenticated, service_role' },
  { name: 'update_food_log', grants: 'authenticated, service_role' },
  { name: 'set_active_plan', grants: 'authenticated, service_role' },
  { name: 'create_support_ticket', grants: 'authenticated, service_role' },
  { name: 'create_patient_report', grants: 'authenticated, service_role' },
  { name: 'admin_platform_stats', grants: 'authenticated, service_role' },
  { name: 'match_documents', grants: 'service_role' },
];

const CLINICAL_TABLES = [
  'patients',
  'patient_nutritionist_relationships',
  'invitations',
  'nutritional_plans',
  'plan_documents',
  'documents_rag',
  'food_logs',
  'food_log_items',
  'tickets',
  'reports',
];

const failures = [];
let checks = 0;

function check(name, assertion) {
  checks += 1;
  try {
    assertion();
    console.log(`PASA  ${name}`);
  } catch (error) {
    failures.push(`${name}: ${error.message}`);
    console.log(`FALLA ${name}: ${error.message}`);
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function readMigrations() {
  return readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.sql'))
    .sort()
    .map((file) => ({ file, sql: readFileSync(join(MIGRATIONS_DIR, file), 'utf8') }));
}

function normalize(sql) {
  return sql.replace(/\s+/g, ' ').toLowerCase();
}

function migrationByName(migrations, name) {
  return migrations.find((migration) => migration.file.startsWith(name));
}

function publicTableNames(sql) {
  const tables = new Set();
  const tablePattern = /create\s+table\s+public\.([a-z_]+)\s*\(/gi;
  let match;
  while ((match = tablePattern.exec(sql)) !== null) tables.add(match[1]);
  return tables;
}

// Extrae nombres de columnas de los CREATE TABLE de este repositorio.
// No pretende ser un parser SQL completo: las definiciones usan una columna
// por línea y las restricciones empiezan con constraint/unique/primary/check.
function tableColumns(sql) {
  const columns = new Map();
  const blockPattern = /create\s+table\s+public\.([a-z_]+)\s*\(([\s\S]*?)\n\);/gi;
  let block;
  while ((block = blockPattern.exec(sql)) !== null) {
    const [, table, body] = block;
    const names = [];
    for (const line of body.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || /^(constraint|unique|primary|check|foreign)\b/i.test(trimmed)) continue;
      const match = trimmed.match(/^([a-z_]+)\s+/i);
      if (match) names.push(match[1].toLowerCase());
    }
    columns.set(table, names);
  }
  return columns;
}

const migrations = readMigrations();
const allRawSql = migrations.map((migration) => migration.sql).join('\n');
const allSql = normalize(allRawSql);
const tables = publicTableNames(allSql);
const columnsByTable = tableColumns(allRawSql);
const hardening = migrationByName(migrations, '0009');

check('existe la migración 0009 de endurecimiento', () => {
  assert(hardening, 'no se encontró supabase/migrations/0009_*.sql');
});

if (hardening) {
  const hardeningSql = normalize(hardening.sql);

  for (const { name, grants } of HARDENED_FUNCTIONS) {
    const revokedFrom = name === 'match_documents' ? 'public, anon, authenticated' : 'public, anon';
    check(`0009 limita los permisos de ${name}`, () => {
      assert(
        new RegExp(
          `revoke execute on function public\\.${name}\\([^)]*\\)\\s+from ${revokedFrom};`,
        ).test(hardeningSql),
        `falta revoke execute on function public.${name}(...) from ${revokedFrom}`,
      );
      assert(
        new RegExp(
          `grant execute on function public\\.${name}\\([^)]*\\)\\s+to ${grants};`,
        ).test(hardeningSql),
        `falta grant execute on function public.${name}(...) to ${grants}`,
      );
    });
  }

  check('0009 no concede funciones endurecidas a roles no autorizados', () => {
    for (const { name } of HARDENED_FUNCTIONS) {
      const grants = [
        ...allSql.matchAll(
          new RegExp(`grant execute on function public\\.${name}\\([^)]*\\)\\s+to ([^;]+);`, 'g'),
        ),
      ].map((match) => match[1].trim());
      for (const grant of grants) {
        const forbidden = name === 'match_documents'
          ? /\b(anon|public|authenticated)\b/
          : /\b(anon|public)\b/;
        assert(
          !forbidden.test(grant),
          `${name} no debe concederse a ${grant}`,
        );
      }
    }
  });

  check('0009 limita el bucket plan-documents por nombre, tamaño y tipo', () => {
    assert(
      hardeningSql.includes('update storage.buckets'),
      'falta la actualización de storage.buckets',
    );
    assert(hardeningSql.includes('public = false'), 'el bucket debe seguir siendo privado');
    assert(
      hardeningSql.includes("where id = 'plan-documents'"),
      "falta where id = 'plan-documents'",
    );
    assert(
      hardeningSql.includes('file_size_limit = 10485760'),
      'falta file_size_limit = 10485760',
    );
    assert(
      hardeningSql.includes(
        "allowed_mime_types = array['application/pdf', 'text/plain', 'text/markdown']",
      ),
      'falta la lista exacta de allowed_mime_types',
    );
  });
}

check('todas las tablas public de las migraciones tienen RLS', () => {
  assert(tables.size > 0, 'no se encontraron tablas public');
  const missing = [...tables].filter(
    (table) => !allSql.includes(`alter table public.${table} enable row level security`),
  );
  assert(missing.length === 0, `tablas sin RLS: ${missing.join(', ')}`);
});

check('documents_rag no tiene acceso de clientes', () => {
  assert(
    /revoke all on public\.documents_rag from anon, authenticated/.test(allSql),
    'falta revoke all sobre documents_rag para anon/authenticated',
  );
  assert(
    !/create policy [a-z_]+ on public\.documents_rag/.test(allSql),
    'documents_rag no debe tener políticas para clientes',
  );
  assert(
    !/grant [^;]+ on (table )?public\.documents_rag to [^;]*(anon|authenticated|public)/.test(
      allSql,
    ),
    'ninguna migración debe conceder acceso a documents_rag a clientes',
  );
});

check('ninguna migración desactiva RLS', () => {
  assert(
    !/disable row level security/.test(allSql),
    'se encontró un disable row level security en las migraciones',
  );
});

check('match_documents solo se concede a service_role', () => {
  assert(
    /revoke execute on function public\.match_documents\([^)]*\) from public, anon, authenticated/.test(allSql),
    'falta revocar match_documents de public/anon/authenticated',
  );
  assert(
    /grant execute on function public\.match_documents\([^)]*\) to service_role/.test(allSql),
    'falta conceder match_documents a service_role',
  );
});

check('el seed no contiene texto con codificación rota', () => {
  const seed = readFileSync(join(ROOT, 'supabase', 'seed.sql'), 'utf8');
  assert(!/[ÃÂ]/.test(seed), 'se encontraron caracteres mojibake (Ã/Â) en seed.sql');
});

check('el seed conserva un nutriólogo y cinco pacientes ficticios', () => {
  const seed = readFileSync(join(ROOT, 'supabase', 'seed.sql'), 'utf8');
  assert(seed.includes('nutri.demo@example.com'), 'falta la nutrióloga demo');
  for (let index = 1; index <= 5; index += 1) {
    assert(
      seed.includes(`paciente.demo${index}@example.com`),
      `falta el paciente demo ${index}`,
    );
  }
  assert(seed.includes('NutriDemo2026!'), 'falta la contraseña de demostración documentada');
  assert(
    /Cambiar o eliminar estas cuentas antes de cualquier uso fuera de la demostración/.test(seed),
    'el seed debe advertir que las cuentas son solo para demostración',
  );
});

check('las tablas clínicas no exponen datos a administradores', () => {
  const policyPattern = /create policy ([a-z_]+) on public\.([a-z_]+) for ([a-z]+)[\s\S]*?;/gi;
  let match;
  while ((match = policyPattern.exec(allSql)) !== null) {
    const [, policyName, table, operation] = match;
    if (!CLINICAL_TABLES.includes(table)) continue;
    assert(
      !policyName.includes('admin') && !operation.includes('admin'),
      `la política ${policyName} sobre ${table} parece dar acceso administrativo`,
    );
    assert(
      !match[0].includes("current_app_role() = 'admin'"),
      `la política ${policyName} sobre ${table} usa el rol admin`,
    );
  }
});

const REQUIRED_DOCS = [
  'docs/architecture/contratos-api.md',
  'docs/diagrams/er-diagram.md',
  'docs/diagrams/er-diagram.puml',
  'docs/security/revision-rls-y-secretos.md',
  'docs/testing/verificar_rls.sql',
];

check('existen los entregables de documentación de la parte 2', () => {
  const missing = REQUIRED_DOCS.filter((file) => !existsSync(join(ROOT, file)));
  assert(missing.length === 0, `faltan: ${missing.join(', ')}`);
});

check('los contratos documentan las RPC y sus parámetros', () => {
  const contracts = readFileSync(join(ROOT, 'docs/architecture/contratos-api.md'), 'utf8');
  const requiredParams = {
    create_food_log: ['p_logged_at', 'p_meal_type', 'p_notes', 'p_client_request_id', 'p_items'],
    update_food_log: ['p_log_id', 'p_logged_at', 'p_meal_type', 'p_notes', 'p_items'],
    create_invitation: ['p_expires_in_days'],
    redeem_invitation: ['p_code'],
    match_documents: ['p_query_embedding', 'p_patient_id', 'p_match_count', 'p_min_similarity'],
  };

  for (const rpc of RPC_FUNCTIONS) {
    assert(contracts.includes(rpc), `falta la RPC ${rpc} en los contratos`);
  }
  for (const [rpc, params] of Object.entries(requiredParams)) {
    for (const param of params) {
      assert(contracts.includes(param), `falta el parámetro ${param} de ${rpc}`);
    }
  }
});

check('los mensajes de error de las migraciones están documentados', () => {
  const contracts = readFileSync(join(ROOT, 'docs/architecture/contratos-api.md'), 'utf8');
  const messages = [...allRawSql.matchAll(/raise exception '([^']+)'/g)].map(
    (match) => match[1],
  );
  assert(messages.length > 0, 'no se encontraron raise exception en las migraciones');
  const missing = messages.filter((message) => !contracts.includes(message));
  assert(missing.length === 0, `faltan mensajes: ${missing.join(' | ')}`);
});

check('el diagrama ER incluye todas las tablas', () => {
  const markdown = readFileSync(join(ROOT, 'docs/diagrams/er-diagram.md'), 'utf8');
  const plantuml = readFileSync(join(ROOT, 'docs/diagrams/er-diagram.puml'), 'utf8');
  for (const table of tables) {
    assert(
      markdown.toLowerCase().includes(table),
      `la tabla ${table} no aparece en er-diagram.md`,
    );
    assert(
      plantuml.includes(`public.${table}`),
      `la tabla ${table} no aparece en er-diagram.puml`,
    );
  }
});

check('las columnas de las migraciones aparecen en contratos y ER', () => {
  const contracts = readFileSync(
    join(ROOT, 'docs/architecture/contratos-api.md'),
    'utf8',
  ).toLowerCase();
  const markdown = readFileSync(join(ROOT, 'docs/diagrams/er-diagram.md'), 'utf8').toLowerCase();
  let total = 0;
  const missing = [];
  for (const [table, columns] of columnsByTable) {
    for (const column of columns) {
      total += 1;
      if (!contracts.includes(column)) missing.push(`contratos: ${table}.${column}`);
      if (!markdown.includes(column)) missing.push(`ER: ${table}.${column}`);
    }
  }
  assert(total >= 100, `solo se detectaron ${total} columnas en las migraciones`);
  assert(missing.length === 0, `faltan columnas: ${missing.join(', ')}`);
});

check('las RPC usadas por el frontend existen y están documentadas', () => {
  const contracts = readFileSync(join(ROOT, 'docs/architecture/contratos-api.md'), 'utf8');
  const servicesDir = join(ROOT, 'frontend', 'src', 'services');
  const rpcNames = new Set();
  for (const file of readdirSync(servicesDir).filter((name) => name.endsWith('.ts'))) {
    const source = readFileSync(join(servicesDir, file), 'utf8');
    for (const match of source.matchAll(/\.rpc\(\s*['"]([a-z_]+)['"]/g)) {
      rpcNames.add(match[1]);
    }
  }

  assert(rpcNames.size > 0, 'no se encontraron llamadas .rpc() en frontend/src/services');
  for (const rpc of rpcNames) {
    assert(contracts.includes(rpc), `la RPC ${rpc} usada por el frontend no está documentada`);
    assert(
      allSql.includes(`create function public.${rpc}(`),
      `la RPC ${rpc} usada por el frontend no existe en las migraciones`,
    );
  }
});

check('no hay secretos reales en archivos versionados', () => {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' })
    .split('\0')
    .filter(Boolean);
  const ignored = new Set(['package-lock.json']);
  const secretPatterns = [
    /\bghp_[A-Za-z0-9]{20,}\b/,
    /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
    /\bsbp_[a-f0-9]{20,}\b/,
    /\bsb_secret_[A-Za-z0-9_-]{20,}\b/,
    /\bsb_publishable_[A-Za-z0-9_-]{20,}\b/,
    /\bsk-[A-Za-z0-9]{20,}\b/,
    /\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\b/,
    /\bSUPABASE_SERVICE_ROLE_KEY\s*=\s*(?!TU_)[^\s]+/,
  ];
  const findings = [];

  for (const file of tracked) {
    if (ignored.has(file) || /\.(png|jpe?g|gif|ico|woff2?|pdf)$/i.test(file)) continue;
    const content = readFileSync(join(ROOT, file), 'utf8');
    for (const pattern of secretPatterns) {
      if (pattern.test(content)) findings.push(`${file} (${pattern.source})`);
    }
  }

  assert(findings.length === 0, `posibles secretos: ${findings.join(', ')}`);
});

check('ningún .env real ni llave privada está versionado', () => {
  const tracked = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);
  const forbidden = tracked.filter(
    (file) =>
      /(^|\/)\.env(\.|$)/.test(file) &&
      !file.endsWith('.env.example') &&
      file !== 'frontend/.env.example',
  );
  const privateKeys = tracked.filter((file) => /\.(pem|key)$/i.test(file));
  const credentialFiles = tracked.filter((file) =>
    /(^|\/)(key|keys|credentials|secrets)\.(txt|json|ya?ml)$/i.test(file),
  );
  assert(forbidden.length === 0, `archivos .env versionados: ${forbidden.join(', ')}`);
  assert(privateKeys.length === 0, `llaves privadas versionadas: ${privateKeys.join(', ')}`);
  assert(
    credentialFiles.length === 0,
    `archivos de credenciales versionados: ${credentialFiles.join(', ')}`,
  );
});

check('el frontend no contiene la service_role', () => {
  const tracked = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .filter((file) => file.startsWith('frontend/') && !file.endsWith('package-lock.json'));
  const findings = tracked.filter((file) => {
    const content = readFileSync(join(ROOT, file), 'utf8');
    return /SUPABASE_SERVICE_ROLE_KEY\s*=\s*(?!TU_)[^\s]+/.test(content);
  });
  assert(findings.length === 0, `service_role encontrada en: ${findings.join(', ')}`);
});

console.log(`\n${checks - failures.length}/${checks} verificaciones pasan.`);
if (failures.length > 0) {
  console.error('\nFallos:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
}
