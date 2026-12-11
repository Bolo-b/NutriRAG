import { Link } from 'react-router-dom';
import { isSupabaseConfigured } from '../services/supabaseClient';

const PLANS = [
  {
    name: 'Nutriólogo',
    price: '$299–$799 MXN / mes',
    detail: 'Según la cantidad de pacientes activos. Incluye panel, planes, registros, invitaciones, alertas y reportes de seguimiento.',
    featured: true,
  },
  {
    name: 'Acompañamiento al paciente',
    price: '+$99–$199 MXN / mes',
    detail: 'Complemento que el nutriólogo puede ofrecer al paciente (“Plan de Acompañamiento Inteligente 24/7”, en modo demostrativo en este proyecto).',
    featured: false,
  },
  {
    name: 'Clínica / Empresarial',
    price: 'A convenir',
    detail: 'Módulos para equipos y clínicas multiespecialista. En esta entrega académica es solo una presentación del modelo, sin contratación real.',
    featured: false,
  },
];

const FEATURES = [
  {
    title: 'Para el paciente',
    text: 'Registro de comidas en lenguaje natural, historial, hábitos y preguntas frecuentes resueltas según el plan indicado por su nutriólogo. El registro por foto y voz queda como fase posterior.',
  },
  {
    title: 'Para el nutriólogo',
    text: 'Pacientes vinculados, planes vigentes, documentos del plan, alertas y tickets, y reportes calculados con registros reales para preparar la consulta.',
  },
  {
    title: 'Seguridad y control',
    text: 'Autenticación, roles y Row Level Security: cada usuario solo accede a su información autorizada. El panel de administración muestra conteos generales, sin datos clínicos individuales.',
  },
];

export default function LandingPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-10 px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <span className="text-sm font-bold uppercase tracking-wider text-sage-700">NutriCompanion</span>
        <div className="flex items-center gap-3">
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              isSupabaseConfigured ? 'bg-sage-100 text-sage-700' : 'bg-amber-100 text-amber-800'
            }`}
          >
            {isSupabaseConfigured ? 'Supabase configurado' : 'Supabase no configurado: revisa frontend/.env.local'}
          </span>
          <Link to="/inicio-sesion" className="text-sm font-semibold text-sage-700 hover:underline">
            Iniciar sesión
          </Link>
          <Link
            to="/registro"
            className="rounded-lg bg-sage-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sage-700"
          >
            Crear cuenta
          </Link>
        </div>
      </header>

      <section className="rounded-3xl bg-white px-8 py-12 text-center shadow-sm ring-1 ring-sage-100">
        <p className="text-sm font-semibold uppercase tracking-wider text-sage-600">Modelo B2B2C · NutriRAG</p>
        <h1 className="mx-auto mt-3 max-w-3xl text-3xl font-bold text-sage-700 sm:text-4xl">
          Acompañamiento nutricional con inteligencia artificial
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-slate-600">
          NutriCompanion ayuda al paciente a seguir su plan y registrar su comida, y al nutriólogo a dar
          seguimiento con menos mensajes repetitivos y mejor preparación. La IA es un complemento del
          profesional, nunca un sustituto: no diagnostica ni modifica el plan alimenticio.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to="/registro"
            className="rounded-lg bg-sage-600 px-5 py-2.5 font-semibold text-white hover:bg-sage-700"
          >
            Crear cuenta gratis
          </Link>
          <Link
            to="/inicio-sesion"
            className="rounded-lg border border-sage-600 px-5 py-2.5 font-semibold text-sage-700 hover:bg-sage-50"
          >
            Iniciar sesión
          </Link>
        </div>
        <p className="mt-3 text-xs text-slate-500">Prueba gratuita de 30 días en el modelo de negocio. Proyecto académico: sin datos clínicos reales y sin pagos en esta entrega.</p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {FEATURES.map((feature) => (
          <article key={feature.title} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-sage-100">
            <h2 className="font-semibold text-sage-700">{feature.title}</h2>
            <p className="mt-2 text-sm text-slate-600">{feature.text}</p>
          </article>
        ))}
      </section>

      <section className="rounded-3xl bg-white p-8 shadow-sm ring-1 ring-sage-100">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-sage-700">Planes y suscripciones</h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">
            Precios propuestos en el Modelo Canvas del proyecto. En esta versión universitaria la gestión es
            <strong> demostrativa</strong>: no se integran pagos reales. El ahorro de tiempo y la retención
            mencionados en el Canvas se tratan como hipótesis de negocio por validar, no como resultados comprobados.
          </p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {PLANS.map((plan) => (
            <article
              key={plan.name}
              className={`rounded-2xl p-6 ${
                plan.featured ? 'bg-sage-700 text-white shadow-sm' : 'bg-sage-50 ring-1 ring-sage-100'
              }`}
            >
              <h3 className={`font-semibold ${plan.featured ? 'text-white' : 'text-sage-700'}`}>{plan.name}</h3>
              <p className={`mt-2 text-xl font-bold ${plan.featured ? 'text-white' : 'text-slate-900'}`}>{plan.price}</p>
              <p className={`mt-3 text-sm ${plan.featured ? 'text-sage-100' : 'text-slate-600'}`}>{plan.detail}</p>
            </article>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-slate-600">
          ¿Eres nutriólogo? Crea tu cuenta y genera invitaciones para tus pacientes. ¿Eres paciente? Regístrate y vincúlate con el código de tu nutriólogo.
        </p>
      </section>

      <footer className="pb-4 text-center text-xs text-slate-500">
        NutriCompanion · Proyecto final universitario · Solo datos ficticios de demostración
      </footer>
    </main>
  );
}
