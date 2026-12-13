"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import type { Guest, WeddingConfig } from "@/lib/db";

type Countdown = { days: number; hours: number; minutes: number; seconds: number };
const emptyCountdown: Countdown = { days: 0, hours: 0, minutes: 0, seconds: 0 };

export default function Invitation({ slug }: { slug: string }) {
  const [config, setConfig] = useState<WeddingConfig | null>(null);
  const [guest, setGuest] = useState<Guest | null>(null);
  const [error, setError] = useState("");
  const [opened, setOpened] = useState(false);
  const [envelopeDismissed, setEnvelopeDismissed] = useState(false);
  const [rsvpOpen, setRsvpOpen] = useState(false);
  const [attending, setAttending] = useState(true);
  const [passes, setPasses] = useState(1);
  const [names, setNames] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState("");
  const [rsvpSubmitted, setRsvpSubmitted] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [countdown, setCountdown] = useState(emptyCountdown);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/config").then(async (response) => {
        if (!response.ok) throw new Error((await response.json()).error ?? "No se pudo cargar la boda.");
        return response.json() as Promise<WeddingConfig>;
      }),
      fetch(`/api/invitations/${encodeURIComponent(slug)}`).then(async (response) => {
        if (!response.ok) throw new Error((await response.json()).error ?? "No se encontró la invitación.");
        return response.json() as Promise<Guest>;
      }),
    ]).then(([wedding, invite]) => {
      if (!active) return;
      setConfig(wedding);
      setGuest(invite);
      setPasses(Math.max(1, invite.confirmed_passes || invite.assigned_passes));
      setNames(invite.guest_names || "");
      setMessage(invite.guest_message || "");
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "No se pudo cargar la invitación.");
    });
    return () => { active = false; };
  }, [slug]);

  useEffect(() => {
    if (!config?.wedding_date) return;
    const update = () => {
      const difference = Math.max(0, new Date(config.wedding_date).getTime() - Date.now());
      setCountdown({
        days: Math.floor(difference / 86400000),
        hours: Math.floor((difference / 3600000) % 24),
        minutes: Math.floor((difference / 60000) % 60),
        seconds: Math.floor((difference / 1000) % 60),
      });
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [config?.wedding_date]);

  useEffect(() => {
    const nodes = document.querySelectorAll(".reveal");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [config, guest, opened]);

  const weddingDate = useMemo(() => config ? new Date(config.wedding_date) : null, [config]);

  async function openInvitation() {
    setOpened(true);
    window.setTimeout(() => setEnvelopeDismissed(true), 1100);
    if (config?.music_url && !audio.current) {
      audio.current = new Audio(config.music_url);
      audio.current.loop = true;
      audio.current.volume = 0.32;
    }
    if (audio.current) {
      try {
        await audio.current.play();
        setMusicPlaying(true);
      } catch {
        setMusicPlaying(false);
      }
    }
  }

  async function toggleMusic() {
    if (!audio.current && config?.music_url) {
      audio.current = new Audio(config.music_url);
      audio.current.loop = true;
      audio.current.volume = 0.32;
    }
    if (!audio.current) return;
    if (musicPlaying) {
      audio.current.pause();
      setMusicPlaying(false);
    } else {
      try {
        await audio.current.play();
        setMusicPlaying(true);
      } catch {
        setError("No se pudo reproducir la música. Revisa el enlace del archivo de audio.");
      }
    }
  }

  async function submitRsvp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setSent("");
    try {
      const response = await fetch(`/api/rsvp/${encodeURIComponent(slug)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attending, confirmed_passes: attending ? passes : 0, guest_names: names, guest_message: message }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo guardar tu respuesta.");
      setGuest(result.guest);
      setSent(result.message);
      setRsvpSubmitted(true);
    } catch (reason) {
      setSent(reason instanceof Error ? reason.message : "No se pudo guardar tu respuesta.");
    } finally {
      setSending(false);
    }
  }

  const images = config?.gallery_urls?.length ? config.gallery_urls : [
    "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=900&q=85",
  ];

  return (
    <main className="invitation-shell">
      {config?.music_url && opened && (
        <button className="music-toggle" onClick={toggleMusic} aria-label={musicPlaying ? "Pausar música" : "Reproducir música"}>
          <span className={musicPlaying ? "music-bars playing" : "music-bars"}><i /><i /><i /></span>
          {musicPlaying ? "Música" : "Activar música"}
        </button>
      )}
      {!envelopeDismissed && (
        <section className={`envelope-screen${opened ? " opening" : ""}${envelopeDismissed ? " dismissed" : ""}`}>
          <div className="envelope-kicker">UNA INVITACIÓN ESPECIAL PARA</div>
          <div className="envelope">
            <div className="envelope-letter">
              <span className="eyebrow">NOS CASAMOS</span>
              <p>{guest?.guest_name ?? "Con mucho cariño"}</p>
              <small>{guest ? `${guest.assigned_passes} ${guest.assigned_passes === 1 ? "pase" : "pases"} reservados` : "Conoce todos los detalles"}</small>
            </div>
            <div className="envelope-back" />
            <div className="envelope-flap" />
            <button className="seal" onClick={openInvitation} aria-label="Abrir invitación"><span> L <i>&amp;</i> M </span></button>
          </div>
          <p className="envelope-hint">Toca el sello para abrir</p>
          {error && <p className="inline-error">{error}</p>}
        </section>
      )}

      <div className={`invitation-content ${opened ? "content-open" : "content-closed"}`}>
        <nav className="invite-nav"><a href="#inicio" className="nav-monogram">L <i>&amp;</i> M</a><a href="#detalles">LOS DETALLES</a><a href="#asistencia">RSVP <span>↗</span></a></nav>
        <section className="hero-section" id="inicio">
          <div className="hero-photo">
            <div className="hero-wash" />
            <div className="hero-content">
              <span className="eyebrow light">CON MUCHO AMOR, TE INVITAMOS A CELEBRAR</span>
              <h1>{config?.couple_names ?? "Laura & Mateo"}</h1>
              <span className="hero-divider">✳</span>
              <p>{weddingDate ? weddingDate.toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" }) : "19 · JUNIO · 2027"}</p>
              {guest && <div className="guest-greeting">Invitación para {guest.guest_name}</div>}
            </div>
            <span className="hero-vertical">UNA HISTORIA QUE CONTINÚA</span>
          </div>
        </section>

        <section className="welcome-copy section-pad reveal">
          <span className="eyebrow">EL COMIENZO DE ALGO HERMOSO</span>
          <p className="script-line">Nos elegimos, cada día.</p>
          <p>{config?.welcome_text ?? "Con mucha ilusión queremos compartir contigo el comienzo de nuestra historia juntos."}</p>
          {guest && <span className="pass-note">Esta invitación está reservada para {guest.assigned_passes} {guest.assigned_passes === 1 ? "persona" : "personas"}.</span>}
        </section>

        <section className="countdown-section section-pad reveal">
          <span className="eyebrow">LA CUENTA REGRESIVA COMIENZA</span>
          <div className="countdown">
            {([["days", "DÍAS"], ["hours", "HORAS"], ["minutes", "MIN"], ["seconds", "SEG"]] as const).map(([key, label]) => (
              <div className="count-unit" key={key}><strong>{String(countdown[key]).padStart(2, "0")}</strong><span>{label}</span></div>
            ))}
          </div>
          <div className="count-caption">19 JUNIO 2027 <span>·</span> VALLE DE BRAVO</div>
        </section>

        <section className="story-section section-pad reveal">
          <div className="story-image image-one" role="img" aria-label="Pareja celebrando su boda" />
          <div className="story-card"><span className="eyebrow">NUESTRA HISTORIA</span><h2>Un día, un sí,<br /><em>para siempre.</em></h2><p>Hay momentos que merecen detener el tiempo. Este es uno de ellos, y sería aún más especial si lo compartimos contigo.</p><span className="signature">Con cariño, L &amp; M</span></div>
        </section>

        <section className="details-section section-pad reveal" id="detalles">
          <span className="eyebrow">ACOMPÁÑANOS</span><h2>El día de <em>nuestra boda</em></h2>
          <div className="event-cards">
            {[
              { title: config?.ceremony_name ?? "Ceremonia", time: "16:00 H", place: config?.ceremony_address ?? "Hacienda Los Olivos, Valle de Bravo", map: config?.ceremony_map_url },
              { title: config?.reception_name ?? "Recepción", time: "18:00 H", place: config?.reception_address ?? "Jardín Las Nubes, Valle de Bravo", map: config?.reception_map_url },
            ].map((event) => <article className="event-card" key={event.title}><span className="event-icon">{event.title.toLowerCase().includes("recep") ? "✳" : "⌂"}</span><span className="eyebrow">{event.time}</span><h3>{event.title}</h3><p>{event.place}</p>{event.map && <a className="text-link" href={event.map} target="_blank" rel="noreferrer">CÓMO LLEGAR <span>↗</span></a>}</article>)}
          </div>
        </section>

        <section className="dress-section section-pad reveal">
          <div className="dress-mark">✳</div><span className="eyebrow">EL CÓDIGO DE VESTIMENTA</span><h2>{config?.dress_code ?? "Formal · jardín"}</h2><p>Nos encantará verte con tu mejor atuendo. Sugerimos calzado cómodo para disfrutar del jardín.</p>
        </section>

        <section className="gallery-section section-pad reveal">
          <div className="gallery-heading"><span className="eyebrow">PEQUEÑOS GRANDES MOMENTOS</span><h2>Un vistazo a <em>nuestro amor</em></h2></div>
          <div className="gallery-grid">{images.slice(0, 3).map((src, index) => <div className={`gallery-frame frame-${index + 1}`} key={`${src}-${index}`}><div className="gallery-image" style={{ backgroundImage: `url("${src}")` }} /><span>{["el comienzo", "nuestra aventura", "para siempre"][index]}</span></div>)}</div>
        </section>

        <section className="extras-section section-pad reveal">
          <article><span className="eyebrow">UN LUGAR PARA DESCANSAR</span><h3>Hospedaje</h3><p>Encuentra recomendaciones para acompañarnos todo el fin de semana.</p>{config?.lodging_url ? <a className="text-link" href={config.lodging_url} target="_blank" rel="noreferrer">VER HOSPEDAJE ↗</a> : <span className="text-link muted">DETALLES PRÓXIMAMENTE</span>}</article>
          <article><span className="eyebrow">TU CARIÑO ES EL MEJOR REGALO</span><h3>Mesa de regalos</h3><p>Tu presencia es lo más importante. Si deseas tener un detalle con nosotros:</p>{config?.registry_url ? <a className="text-link" href={config.registry_url} target="_blank" rel="noreferrer">VER MESA DE REGALOS ↗</a> : <span className="text-link muted">CON MUCHO CARIÑO</span>}</article>
        </section>

        <section className="rsvp-section section-pad reveal" id="asistencia">
          <span className="eyebrow">NOS HARÍA MUY FELICES</span><h2>¿Nos acompañas?</h2><p>Confírmanos antes del 1 de junio de 2027</p>
          <button className="button button-dark" onClick={() => { setSent(""); setRsvpSubmitted(false); setRsvpOpen(true); }}>Confirmar asistencia <span>↗</span></button>
          {guest && guest.rsvp_status !== "pending" && <span className="saved-status">Tu respuesta: {guest.rsvp_status === "attending" ? "¡Nos acompañas!" : "No podrás asistir"}</span>}
        </section>
        {error && opened && <p className="inline-error page-error">{error}</p>}
        <footer className="invite-footer"><span>HECHO CON AMOR</span><strong>{config?.couple_names ?? "Laura & Mateo"}</strong><span>19 · 06 · 2027</span></footer>
      </div>

      {rsvpOpen && <div className="sheet-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setRsvpOpen(false); }}>
        <section className="rsvp-sheet" role="dialog" aria-modal="true" aria-labelledby="rsvp-title">
          <button className="sheet-close" onClick={() => setRsvpOpen(false)} aria-label="Cerrar">×</button><div className="sheet-handle" />
          {rsvpSubmitted ? <div className="rsvp-success"><span>✳</span><h2>¡Qué emoción!</h2><p>{sent}</p><button className="button button-dark" onClick={() => setRsvpOpen(false)}>Volver a la invitación</button></div> : <>
            <span className="eyebrow">19 · JUNIO · 2027</span><h2 id="rsvp-title">Confirma tu <em>asistencia</em></h2><p className="sheet-description">{guest?.guest_name ? `Hola, ${guest.guest_name}.` : "Nos encantará saber de ti."} ¿Podrás acompañarnos?</p>
            <form onSubmit={submitRsvp}>
              <div className="attendance-options"><button type="button" className={attending ? "attendance-option selected" : "attendance-option"} onClick={() => setAttending(true)}>Sí, ahí estaré</button><button type="button" className={!attending ? "attendance-option selected" : "attendance-option"} onClick={() => setAttending(false)}>No podré asistir</button></div>
              {attending && <label className="form-field">¿Cuántas personas asistirán?<select value={passes} onChange={(event) => setPasses(Number(event.target.value))}>{Array.from({ length: guest?.assigned_passes ?? 1 }, (_, index) => <option value={index + 1} key={index}>{index + 1} {index === 0 ? "persona" : "personas"}</option>)}</select></label>}
              {attending && <label className="form-field">Nombres de quienes asistirán<input value={names} onChange={(event) => setNames(event.target.value)} placeholder="Nombre y apellido" maxLength={1000} /></label>}
              <label className="form-field">Mensaje o restricciones alimentarias<textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Déjanos saber si tienes alguna petición especial..." rows={3} maxLength={2000} /></label>
              {sent && <p className="form-error" role="alert">{sent}</p>}
              <button className="button button-dark submit-rsvp" type="submit" disabled={sending}>{sending ? "Guardando..." : "Enviar confirmación"} <span>↗</span></button>
            </form>
          </>}
        </section>
      </div>}
    </main>
  );
}
