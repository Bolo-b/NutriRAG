# Diagrama entidad-relación (ER)

**Proyecto:** NutriCompanion (NutriRAG)
**Fuente:** `supabase/migrations/0001` a `0009`
**Fecha:** 10 de diciembre de 2026

El diagrama muestra las tablas del esquema `public`, la tabla externa `auth.users` que origina los perfiles y las relaciones declaradas por llaves foráneas. Los detalles de columnas, restricciones y permisos están en [los contratos de API](../architecture/contratos-api.md).

> **Lectura de seguridad:** todas las tablas `public` tienen RLS activo. `documents_rag` no tiene políticas para clientes y solo `service_role` puede leerla o invocarla mediante `match_documents`. Los administradores solo consultan perfiles y conteos agregados, nunca tablas clínicas.

## Diagrama Mermaid

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1 perfil"
    PROFILES ||--o| NUTRITIONISTS : "rol nutritionist"
    PROFILES ||--o| PATIENTS : "rol patient"
    PATIENTS ||--o{ PATIENT_NUTRITIONIST_RELATIONSHIPS : "paciente"
    NUTRITIONISTS ||--o{ PATIENT_NUTRITIONIST_RELATIONSHIPS : "nutriologo"
    NUTRITIONISTS ||--o{ INVITATIONS : "crea"
    PATIENTS ||--o{ INVITATIONS : "canjea"
    PATIENTS ||--o{ NUTRITIONAL_PLANS : "recibe"
    NUTRITIONISTS ||--o{ NUTRITIONAL_PLANS : "crea"
    PATIENTS ||--o{ PLAN_DOCUMENTS : "documentos del paciente"
    NUTRITIONISTS ||--o{ PLAN_DOCUMENTS : "sube"
    NUTRITIONAL_PLANS ||--o{ PLAN_DOCUMENTS : "adjuntos"
    PLAN_DOCUMENTS ||--o{ DOCUMENTS_RAG : "fragmentos"
    PATIENTS ||--o{ DOCUMENTS_RAG : "contexto"
    PATIENTS ||--o{ FOOD_LOGS : "registra"
    FOOD_LOGS ||--o{ FOOD_LOG_ITEMS : "contiene"
    PATIENTS ||--o{ TICKETS : "solicita"
    NUTRITIONISTS ||--o{ TICKETS : "atiende"
    PROFILES ||--o{ TICKETS : "created_by"
    PATIENTS ||--o{ REPORTS : "reporte"
    NUTRITIONISTS ||--o{ REPORTS : "genera"
    NUTRITIONISTS ||--o{ EDUCATIONAL_CONTENT : "autor"
    NUTRITIONISTS ||--o{ EDUCATIONAL_CONTENT : "revisa"

    AUTH_USERS {
        uuid id PK
        text email
    }

    PROFILES {
        uuid id PK
        user_role role
        text full_name
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    NUTRITIONISTS {
        uuid id PK
        text professional_license
        text clinic_name
        timestamptz created_at
        timestamptz updated_at
    }

    PATIENTS {
        uuid id PK
        timestamptz consent_accepted_at
        timestamptz created_at
        timestamptz updated_at
    }

    PATIENT_NUTRITIONIST_RELATIONSHIPS {
        uuid id PK
        uuid patient_id FK
        uuid nutritionist_id FK
        text status
        timestamptz started_at
        timestamptz ended_at
        timestamptz created_at
        timestamptz updated_at
    }

    INVITATIONS {
        uuid id PK
        uuid nutritionist_id FK
        text code_hash UK
        timestamptz expires_at
        uuid redeemed_by FK
        timestamptz redeemed_at
        timestamptz created_at
    }

    NUTRITIONAL_PLANS {
        uuid id PK
        uuid patient_id FK
        uuid nutritionist_id FK
        text title
        integer version
        text status
        timestamptz created_at
        timestamptz updated_at
    }

    PLAN_DOCUMENTS {
        uuid id PK
        uuid uploaded_by FK
        uuid patient_id FK
        uuid plan_id FK
        text scope
        text file_name
        text mime_type
        integer size_bytes
        text storage_path UK
        integer version
        text status
        timestamptz approved_at
        timestamptz created_at
        timestamptz updated_at
    }

    DOCUMENTS_RAG {
        uuid id PK
        uuid plan_document_id FK
        uuid patient_id FK
        text scope
        integer chunk_index
        text content
        vector embedding
        integer plan_version
        boolean is_current
        jsonb metadata
        timestamptz created_at
    }

    FOOD_LOGS {
        uuid id PK
        uuid patient_id FK
        timestamptz logged_at
        text meal_type
        text input_method
        text notes
        text uncertainty_level
        text client_request_id UK
        timestamptz created_at
        timestamptz updated_at
    }

    FOOD_LOG_ITEMS {
        uuid id PK
        uuid food_log_id FK
        text food_name
        numeric quantity
        text unit
        boolean is_estimated
        timestamptz created_at
    }

    TICKETS {
        uuid id PK
        uuid patient_id FK
        uuid nutritionist_id FK
        uuid created_by FK
        smallint level
        text priority
        text status
        text summary
        text nutritionist_response
        timestamptz created_at
        timestamptz updated_at
        timestamptz resolved_at
    }

    REPORTS {
        uuid id PK
        uuid patient_id FK
        uuid nutritionist_id FK
        integer period_days
        jsonb content
        text generated_by
        timestamptz created_at
    }

    EDUCATIONAL_CONTENT {
        uuid id PK
        uuid author_id FK
        text title
        text summary
        text source_name
        text source_url
        text_array tags
        text status
        uuid reviewed_by FK
        timestamptz reviewed_at
        timestamptz created_at
        timestamptz updated_at
    }
```

## Reglas que el diagrama refleja

- **Un perfil, un rol.** `profiles` es la raíz; `nutritionists` y `patients` comparten su `id` con `profiles` y con `auth.users`.
- **Un plan activo por paciente.** `nutritional_plans` tiene un índice único parcial sobre `patient_id` cuando `status = 'active'`.
- **Una vinculación activa por par.** `patient_nutritionist_relationships` tiene un índice único parcial sobre `(patient_id, nutritionist_id)` cuando `status = 'active'`.
- **Invitaciones de un solo uso.** `invitations.code_hash` es único; `redeemed_by` y `redeemed_at` se llenan juntos.
- **Registro alimenticio atómico.** `food_logs` y `food_log_items` se crean o editan juntos mediante RPC; `unique (patient_id, client_request_id)` da idempotencia.
- **RAG separado de clientes.** `plan_documents` guarda metadatos; `documents_rag` guarda fragmentos vectoriales y no tiene acceso de cliente.
- **Tickets y reportes con dueño.** Cada ticket/reporte pertenece a un paciente y a un nutriólogo; las políticas RLS filtran por ambas partes.
- **Biblioteca con revisión.** `educational_content.author_id` y `reviewed_by` apuntan a nutriólogos; el paciente solo ve `aprobado`.

## Cómo regenerar o revisar

El diagrama se mantiene a mano a partir de las migraciones. Antes de cambiar una tabla o una relación:

1. Crear una migración nueva; no editar una migración ya aplicada.
2. Actualizar este archivo y `docs/architecture/contratos-api.md`.
3. Ejecutar `node docs/testing/verificar_parte2.mjs`.
4. Confirmar que el diagrama y las migraciones coinciden en el pull request.

La versión PlantUML para el documento universitario está en [`er-diagram.puml`](er-diagram.puml).
