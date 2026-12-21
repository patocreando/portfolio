import { type FormEvent, useState } from 'react';
import { ArrowUpRight, Check, Instagram, Linkedin, Mail, TriangleAlert } from 'lucide-react';

const DESTINATION_EMAIL = 'ulisesjgonzalez2045@gmail.com';
const FORMSUBMIT_ENDPOINT = `https://formsubmit.co/ajax/${DESTINATION_EMAIL}`;

interface FormState {
  name: string;
  email: string;
  brandUrl: string;
  clientRole: string;
  runningAds: string;
  monthlyVolume: string;
  message: string;
}

const INITIAL_FORM: FormState = {
  name: '',
  email: '',
  brandUrl: '',
  clientRole: '',
  runningAds: '',
  monthlyVolume: '',
  message: '',
};

type SubmitStatus =
  | { type: 'idle' }
  | { type: 'submitting' }
  | { type: 'success'; title: string; copy: string }
  | { type: 'error'; title: string; copy: string };

export function ContactSection() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [status, setStatus] = useState<SubmitStatus>({ type: 'idle' });

  const buildMailtoHref = () => {
    const subjectName = form.name.trim().replace(/[\r\n\t]/g, ' ').slice(0, 80);
    const subject = `Consulta portfolio — ${subjectName || 'nuevo proyecto'}`;
    const body = [
      'Hola Ulises,',
      '',
      `Soy ${form.name.trim() || '—'}.`,
      `Email: ${form.email.trim() || '—'}`,
      `Web / Instagram: ${form.brandUrl.trim() || 'No informado'}`,
      `Perfil: ${form.clientRole || 'No informado'}`,
      `¿Pauta hoy en Meta/TikTok?: ${form.runningAds || 'No informado'}`,
      `Creativos por mes: ${form.monthlyVolume || 'No informado'}`,
      '',
      form.message.trim(),
    ].join('\n');

    return `mailto:${DESTINATION_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus({ type: 'submitting' });

    const subjectName = form.name.trim().replace(/[\r\n\t]/g, ' ').slice(0, 80);
    const subject = `Consulta portfolio — ${subjectName || 'nuevo proyecto'}`;

    try {
      const response = await fetch(FORMSUBMIT_ENDPOINT, {
        method: 'POST',
        credentials: 'omit',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          web_o_instagram: form.brandUrl.trim() || 'No informado',
          perfil: form.clientRole || 'No informado',
          pauta_meta_tiktok: form.runningAds || 'No informado',
          creativos_por_mes: form.monthlyVolume || 'No informado',
          message: form.message.trim(),
          _subject: subject,
          _template: 'table',
        }),
      });

      if (!response.ok) throw new Error('submit_failed');
      const data = (await response.json()) as { success?: boolean | string };
      if (!data || (data.success !== true && data.success !== 'true')) {
        throw new Error('submit_not_accepted');
      }

      setStatus({
        type: 'success',
        title: 'Consulta enviada',
        copy: 'Recibí tu mensaje. Te respondo al correo que dejaste.',
      });
      setForm(INITIAL_FORM);
    } catch {
      setStatus({
        type: 'error',
        title: 'No pude enviar la consulta',
        copy: 'Podés enviarme el mensaje directo desde tu correo con el botón de abajo.',
      });
    }
  };

  const fieldClass =
    'w-full rounded-xl border border-white/10 bg-[#161A20]/90 px-4 py-3 text-base sm:text-sm text-[#F3F5F6] placeholder:text-[#9CA0A5]/65 transition-colors focus:border-[#CFE65A]/60 focus:outline-none';

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="scroll-mt-20 border-t border-white/[0.06] bg-[#0F1215]/76 pt-24 pb-14 lg:pt-32"
    >
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="grid gap-12 lg:grid-cols-[0.88fr_1.12fr] lg:gap-16">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-[#9CA0A5] uppercase">
              Contacto directo
            </p>
            <h2
              id="contact-heading"
              className="mt-3 font-display text-[clamp(2.25rem,4.5vw,3.8rem)] leading-[0.98] font-semibold tracking-[-0.045em] text-[#F3F5F6]"
            >
              ¿Qué querés <span className="text-[#CFE65A]">testear?</span>
            </h2>

            <p className="mt-6 max-w-md text-[15px] leading-7 text-[#9CA0A5]">
              Contame qué vendés, dónde pautás y cuántos creativos nuevos necesitás. Te respondo
              directo con disponibilidad y una propuesta.
            </p>

            <div className="mt-10 flex flex-col gap-3 sm:flex-row lg:flex-col">
              <a
                href="https://www.instagram.com/patocreando.studio/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[56px] items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#161A20]/88 px-5 py-3 transition-colors hover:border-[#CFE65A]/45"
              >
                <span className="flex items-center gap-3">
                  <Instagram className="h-4 w-4 text-[#CFE65A]" aria-hidden="true" />
                  <span>
                    <span className="block text-xs text-[#9CA0A5]">Instagram</span>
                    <strong className="block text-sm font-semibold text-[#F3F5F6]">
                      @patocreando.studio
                    </strong>
                  </span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-[#9CA0A5]" aria-hidden="true" />
              </a>

              <a
                href="https://www.linkedin.com/in/ulisesgonzalezjur/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[56px] items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#161A20]/88 px-5 py-3 transition-colors hover:border-[#CFE65A]/45"
              >
                <span className="flex items-center gap-3">
                  <Linkedin className="h-4 w-4 text-[#CFE65A]" aria-hidden="true" />
                  <span>
                    <span className="block text-xs text-[#9CA0A5]">LinkedIn</span>
                    <strong className="block text-sm font-semibold text-[#F3F5F6]">
                      Ulises Gonzalez
                    </strong>
                  </span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-[#9CA0A5]" aria-hidden="true" />
              </a>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="grid gap-4" autoComplete="on">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className="mb-1.5 block text-xs font-medium text-[#9CA0A5]">
                  Nombre / Marca
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  maxLength={120}
                  autoComplete="name"
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Tu nombre o marca"
                  className={fieldClass}
                />
              </div>

              <div>
                <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-[#9CA0A5]">
                  Correo electrónico
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="nombre@marca.com"
                  className={fieldClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="brandUrl" className="mb-1.5 block text-xs font-medium text-[#9CA0A5]">
                Web o Instagram de la marca
              </label>
              <input
                id="brandUrl"
                name="brandUrl"
                type="text"
                maxLength={180}
                value={form.brandUrl}
                onChange={(e) => setForm((prev) => ({ ...prev, brandUrl: e.target.value }))}
                placeholder="https://... o @tumarca"
                className={fieldClass}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="clientRole"
                  className="mb-1.5 block text-xs font-medium text-[#9CA0A5]"
                >
                  ¿Sos marca, agencia o media buyer?
                </label>
                <select
                  id="clientRole"
                  name="clientRole"
                  required
                  value={form.clientRole}
                  onChange={(e) => setForm((prev) => ({ ...prev, clientRole: e.target.value }))}
                  className={fieldClass}
                >
                  <option value="" disabled>
                    Seleccioná una opción
                  </option>
                  <option value="Marca">Marca</option>
                  <option value="Agencia">Agencia</option>
                  <option value="Media buyer freelance">Media buyer freelance</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="runningAds"
                  className="mb-1.5 block text-xs font-medium text-[#9CA0A5]"
                >
                  ¿Pautás hoy en Meta/TikTok?
                </label>
                <select
                  id="runningAds"
                  name="runningAds"
                  required
                  value={form.runningAds}
                  onChange={(e) => setForm((prev) => ({ ...prev, runningAds: e.target.value }))}
                  className={fieldClass}
                >
                  <option value="" disabled>
                    Seleccioná una opción
                  </option>
                  <option value="Sí, activo">Sí, activo</option>
                  <option value="Pauté antes">Pauté antes</option>
                  <option value="Todavía no">Todavía no</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="monthlyVolume"
                className="mb-1.5 block text-xs font-medium text-[#9CA0A5]"
              >
                ¿Cuántos creativos nuevos necesitás por mes?
              </label>
              <select
                id="monthlyVolume"
                name="monthlyVolume"
                required
                value={form.monthlyVolume}
                onChange={(e) => setForm((prev) => ({ ...prev, monthlyVolume: e.target.value }))}
                className={fieldClass}
              >
                <option value="" disabled>
                  Seleccioná una opción
                </option>
                <option value="1 a 3">1 a 3</option>
                <option value="4 a 8">4 a 8</option>
                <option value="9 o más">9 o más</option>
                <option value="No sé todavía">No sé todavía</option>
              </select>
            </div>

            <div>
              <label htmlFor="message" className="mb-1.5 block text-xs font-medium text-[#9CA0A5]">
                Contame la idea y las referencias
              </label>
              <textarea
                id="message"
                name="message"
                rows={4}
                required
                maxLength={2000}
                value={form.message}
                onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
                placeholder="Qué vendés, objetivo de la pieza y referencias si tenés."
                className={`${fieldClass} resize-y`}
              />
            </div>

            <button
              type="submit"
              disabled={status.type === 'submitting'}
              className="mt-1 inline-flex min-h-[54px] items-center justify-between rounded-xl bg-[#CFE65A] px-6 text-sm font-semibold text-[#0F1215] transition-colors hover:bg-[#daf06e] disabled:opacity-70"
            >
              <span>
                {status.type === 'submitting' ? 'Enviando…' : 'Enviar consulta'}
              </span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>

            {(status.type === 'success' || status.type === 'error') && (
              <div
                role="status"
                aria-live="polite"
                className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
                  status.type === 'error'
                    ? 'border-red-400/30 bg-red-950/30 text-red-100'
                    : 'border-[#CFE65A]/35 bg-[#CFE65A]/10 text-[#F3F5F6]'
                }`}
              >
                {status.type === 'error' ? (
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
                ) : (
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#CFE65A]" aria-hidden="true" />
                )}
                <div>
                  <strong className="block font-semibold">{status.title}</strong>
                  <p className="mt-0.5 text-xs text-[#9CA0A5]">{status.copy}</p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[#9CA0A5]">
              <a
                href={buildMailtoHref()}
                className="inline-flex items-center gap-1.5 text-[#F3F5F6] transition-colors hover:text-[#CFE65A]"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>¿Preferís escribir desde tu correo?</span>
              </a>
              <span className="text-[11px] text-[#9CA0A5]/80">
                Envío directo vía{' '}
                <a
                  href="https://formsubmit.co/privacy.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2 hover:text-[#F3F5F6]"
                >
                  FormSubmit
                </a>
                .
              </span>
            </div>
          </form>
        </div>

        <footer className="mt-20 flex flex-col justify-between gap-3 border-t border-white/[0.08] pt-8 text-[11px] tracking-[0.08em] text-[#9CA0A5]/80 uppercase sm:flex-row">
          <span>Pato Creando · Productor audiovisual y creative de performance</span>
          <span>Argentina · LATAM · © 2026</span>
        </footer>
      </div>
    </section>
  );
}
