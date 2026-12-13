"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Guest, WeddingConfig } from "@/lib/db";

type GuestDraft = { guest_name: string; assigned_passes: number; notes: string };
const newGuest = (): GuestDraft => ({ guest_name: "", assigned_passes: 2, notes: "" });
const statusNames: Record<string, string> = { pending: "Pendiente", attending: "Asistirá", declined: "No asistirá" };

export default function AdminDashboard() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [pin, setPin] = useState("");
  const [loginError, setLoginError] = useState("");
  const [guests, setGuests] = useState<Guest[]>([]);
  const [config, setConfig] = useState<WeddingConfig | null>(null);
  const [draft, setDraft] = useState<GuestDraft>(newGuest());
  const [editing, setEditing] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [activeTab, setActiveTab] = useState<"guests" | "settings">("guests");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    const [guestResponse, configResponse] = await Promise.all([fetch("/api/guests"), fetch("/api/config")]);
    if (guestResponse.status === 401) {
      setAuthenticated(false);
      return;
    }
    setAuthenticated(true);
    const guestData = await guestResponse.json();
    const configData = await configResponse.json();
    if (!guestResponse.ok) throw new Error(guestData.error ?? "No se pudieron cargar los invitados.");
    if (!configResponse.ok) throw new Error(configData.error ?? "No se pudo cargar la configuración.");
    setGuests(guestData);
    setConfig(configData);
    setAuthenticated(true);
  }, []);

  useEffect(() => {
    fetch("/api/admin/login").then((response) => response.json()).then((data) => {
      if (data.authenticated) loadData().catch((error: unknown) => setNotice(error instanceof Error ? error.message : "Error al cargar."));
      else setAuthenticated(false);
    }).catch(() => setAuthenticated(false));
  }, [loadData]);

  useEffect(() => {
    if (!authenticated) return;
    const timer = window.setInterval(() => {
      fetch("/api/guests").then(async (response) => {
        const data = await response.json();
        if (response.status === 401) {
          setAuthenticated(false);
          throw new Error("La sesión expiró. Vuelve a ingresar tu PIN.");
        }
        if (!response.ok) throw new Error(data.error ?? "No se pudo actualizar la lista.");
        setGuests(data);
      }).catch((error: unknown) => setNotice(error instanceof Error ? error.message : "No se pudo actualizar la lista."));
    }, 15000);
    return () => window.clearInterval(timer);
  }, [authenticated]);

  const visibleGuests = useMemo(() => guests.filter((guest) =>
    (filter === "all" || guest.rsvp_status === filter) &&
    `${guest.guest_name} ${guest.guest_message ?? ""}`.toLowerCase().includes(query.toLowerCase()),
  ), [filter, guests, query]);
  const stats = useMemo(() => ({
    passes: guests.reduce((total, guest) => total + guest.assigned_passes, 0),
    confirmed: guests.reduce((total, guest) => total + (guest.rsvp_status === "attending" ? guest.confirmed_passes : 0), 0),
    pending: guests.filter((guest) => guest.rsvp_status === "pending").length,
    declined: guests.filter((guest) => guest.rsvp_status === "declined").length,
  }), [guests]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginError("");
    const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin }) });
    const result = await response.json();
    if (!response.ok) { setLoginError(result.error ?? "No se pudo iniciar sesión."); return; }
    setAuthenticated(true);
    try { await loadData(); } catch (error) { setNotice(error instanceof Error ? error.message : "Error al cargar."); }
  }

  async function saveGuest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(editing ? `/api/guests/${editing}` : "/api/guests", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo guardar.");
      setGuests((current) => editing ? current.map((guest) => guest.id === editing ? result : guest) : [...current, result].sort((a, b) => a.guest_name.localeCompare(b.guest_name)));
      setDraft(newGuest());
      setEditing(null);
      setNotice(editing ? "Los cambios quedaron guardados." : "Invitado agregado. Ya puedes compartir su enlace.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "No se pudo guardar."); }
    finally { setBusy(false); }
  }

  async function saveConfig(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!config) return;
    setBusy(true);
    try {
      const response = await fetch("/api/config", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(config) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudieron guardar los ajustes.");
      setConfig(result);
      setNotice("Los detalles de la boda quedaron actualizados.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "No se pudieron guardar los ajustes."); }
    finally { setBusy(false); }
  }

  async function copyInvite(guest: Guest) {
    const url = `${window.location.origin}/i/${guest.slug}`;
    try {
      await navigator.clipboard.writeText(`¡Hola! Aquí está nuestra invitación: ${url}`);
      setNotice(`Enlace de ${guest.guest_name} copiado, listo para WhatsApp.`);
    } catch {
      setNotice(`No se pudo copiar automáticamente. Comparte este enlace: ${url}`);
    }
  }

  async function deleteGuest(guest: Guest) {
    if (!window.confirm(`¿Eliminar la invitación de ${guest.guest_name}?`)) return;
    const response = await fetch(`/api/guests/${guest.id}`, { method: "DELETE" });
    const result = await response.json();
    if (!response.ok) { setNotice(result.error ?? "No se pudo eliminar."); return; }
    setGuests((current) => current.filter((item) => item.id !== guest.id));
    setNotice("Invitado eliminado.");
  }

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    setAuthenticated(false);
  }

  if (authenticated === null) return <main className="admin-loading">Cargando panel…</main>;
  if (!authenticated) return <main className="admin-login-page"><form className="login-card" onSubmit={login}><span className="admin-monogram">L <i>&amp;</i> M</span><span className="eyebrow">PANEL DE ORGANIZACIÓN</span><h1>Qué gusto verte.</h1><p>Ingresa tu PIN para gestionar la invitación.</p><label className="form-field">PIN de acceso<input type="password" inputMode="numeric" autoComplete="current-password" value={pin} onChange={(event) => setPin(event.target.value)} required /></label>{loginError && <p className="form-error">{loginError}</p>}<button className="button button-dark" type="submit">Entrar al panel <span>↗</span></button><Link href="/" className="back-link">← Volver a la invitación</Link></form></main>;

  return <main className="admin-page">
    <header className="admin-header"><Link href="/" className="admin-monogram">L <i>&amp;</i> M</Link><div><span className="eyebrow">CELEBRACIÓN DE</span><strong>{config?.couple_names ?? "Laura & Mateo"}</strong></div><button className="logout-button" onClick={logout}>Cerrar sesión <span>↗</span></button></header>
    <div className="admin-content">
      <div className="admin-heading"><div><span className="eyebrow">PANEL DE ORGANIZACIÓN</span><h1>Hola, qué gusto <em>verte.</em></h1><p>Desde aquí puedes llevar el control de cada detalle.</p></div><span className="admin-heading-flower">✳</span></div>
      <div className="stats-grid">
        <article className="stat-card stat-highlight"><span>PASES ASIGNADOS</span><strong>{stats.passes}</strong><small>en total</small></article>
        <article className="stat-card"><span>PASES CONFIRMADOS</span><strong>{stats.confirmed}</strong><small>asistirán</small></article>
        <article className="stat-card"><span>PENDIENTES</span><strong>{stats.pending}</strong><small>por responder</small></article>
        <article className="stat-card"><span>NO ASISTIRÁN</span><strong>{stats.declined}</strong><small>invitaciones</small></article>
      </div>
      <div className="admin-tabs"><button className={activeTab === "guests" ? "active" : ""} onClick={() => setActiveTab("guests")}>Invitados <span>{guests.length}</span></button><button className={activeTab === "settings" ? "active" : ""} onClick={() => setActiveTab("settings")}>Detalles de la boda</button><span className="live-indicator"><i /> ACTUALIZACIÓN CADA 15 S</span></div>
      {notice && <div className="admin-notice" role="status">{notice}<button onClick={() => setNotice("")}>×</button></div>}

      {activeTab === "guests" ? <div className="admin-main-grid">
        <section className="admin-panel guest-form-panel"><div className="panel-title"><span className="eyebrow">{editing ? "EDITAR INVITACIÓN" : "NUEVA INVITACIÓN"}</span><h2>{editing ? "Actualizar invitado" : "Agregar invitado"}</h2></div>
          <form onSubmit={saveGuest}>
            <label className="form-field">Nombre de invitado o familia<input value={draft.guest_name} onChange={(event) => setDraft({ ...draft, guest_name: event.target.value })} placeholder="Ej. Familia García" required /></label>
            <label className="form-field">Pases asignados<input type="number" min={1} max={20} value={draft.assigned_passes} onChange={(event) => setDraft({ ...draft, assigned_passes: Number(event.target.value) })} required /></label>
            <label className="form-field">Notas internas<textarea rows={3} value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} placeholder="Alergias, relación, detalles..." /></label>
            <button type="submit" className="button button-dark form-submit" disabled={busy}>{busy ? "Guardando…" : editing ? "Guardar cambios" : "Crear invitación"} <span>↗</span></button>
            {editing && <button type="button" className="cancel-edit" onClick={() => { setEditing(null); setDraft(newGuest()); }}>Cancelar edición</button>}
          </form>
          <div className="form-tip"><span>✳</span> Al crear la invitación generaremos un enlace privado para compartir por WhatsApp.</div>
        </section>
        <section className="admin-panel guest-list-panel">
          <div className="list-heading"><div><span className="eyebrow">SEGUIMIENTO</span><h2>Lista de invitados</h2></div><a className="export-button" href="/api/admin/export">↓ <span>Exportar CSV</span></a></div>
          <div className="list-controls"><input aria-label="Buscar invitados" placeholder="Buscar invitado..." value={query} onChange={(event) => setQuery(event.target.value)} /><select aria-label="Filtrar por estado" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">Todos los estados</option><option value="pending">Pendiente</option><option value="attending">Asistirá</option><option value="declined">No asistirá</option></select></div>
          <div className="guest-table-wrap"><table className="guest-table"><thead><tr><th>INVITADO</th><th>PASES</th><th>ESTADO</th><th>ENLACE Y ACCIONES</th></tr></thead><tbody>
            {visibleGuests.map((guest) => <tr key={guest.id}><td><strong>{guest.guest_name}</strong>{guest.guest_names && <small>{guest.guest_names}</small>}{guest.guest_message && <small className="guest-message">{guest.guest_message}</small>}</td><td>{guest.rsvp_status === "attending" ? `${guest.confirmed_passes}/${guest.assigned_passes}` : `—/${guest.assigned_passes}`}</td><td><span className={`status-pill status-${guest.rsvp_status}`}>{statusNames[guest.rsvp_status]}</span></td><td><div className="row-actions"><button onClick={() => copyInvite(guest)} title="Copiar enlace para WhatsApp">Compartir ↗</button><button onClick={() => { setEditing(guest.id); setDraft({ guest_name: guest.guest_name, assigned_passes: guest.assigned_passes, notes: guest.notes ?? "" }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Editar</button><button onClick={() => deleteGuest(guest)} aria-label={`Eliminar ${guest.guest_name}`}>×</button></div></td></tr>)}
            {!visibleGuests.length && <tr><td className="empty-table" colSpan={4}>No hay invitados que coincidan con esta búsqueda.</td></tr>}
          </tbody></table></div>
          <div className="list-footer">{visibleGuests.length} de {guests.length} invitaciones <span>Los cambios se actualizan automáticamente</span></div>
        </section>
      </div> : <section className="admin-panel settings-panel">
        {config && <form onSubmit={saveConfig}><div className="panel-title"><span className="eyebrow">PERSONALIZA TU INVITACIÓN</span><h2>Detalles de la boda</h2><p>Edita estos datos y se actualizarán en la invitación.</p></div>
          <div className="settings-grid">
            {([
              ["couple_names", "Nombres de los novios", "text"], ["wedding_date", "Fecha y hora", "datetime-local"],
              ["ceremony_name", "Nombre de ceremonia", "text"], ["ceremony_address", "Dirección de ceremonia", "text"], ["ceremony_map_url", "Enlace de mapa de ceremonia", "url"],
              ["reception_name", "Nombre de recepción", "text"], ["reception_address", "Dirección de recepción", "text"], ["reception_map_url", "Enlace de mapa de recepción", "url"],
              ["dress_code", "Código de vestimenta", "text"], ["music_url", "Enlace de música (mp3)", "url"], ["registry_url", "Enlace de mesa de regalos", "url"], ["lodging_url", "Enlace de hospedaje", "url"],
            ] as const).map(([field, label, type]) => <label className="form-field" key={field}>{label}<input type={type} value={field === "wedding_date" ? config.wedding_date.slice(0, 16) : config[field] as string} onChange={(event) => setConfig({ ...config, [field]: event.target.value })} /></label>)}
            <label className="form-field full-field">Mensaje de bienvenida<textarea rows={3} value={config.welcome_text} onChange={(event) => setConfig({ ...config, welcome_text: event.target.value })} /></label>
            <label className="form-field full-field">Fotos de galería (URLs separadas por línea)<textarea rows={3} value={config.gallery_urls.join("\n")} onChange={(event) => setConfig({ ...config, gallery_urls: event.target.value.split("\n").map((url) => url.trim()).filter(Boolean) })} placeholder="https://..." /></label>
          </div><button className="button button-dark" type="submit" disabled={busy}>{busy ? "Guardando…" : "Guardar cambios"} <span>↗</span></button>
        </form>}
      </section>}
      <footer className="admin-footer">Con cariño, para celebrar una historia única <span>✳</span></footer>
    </div>
  </main>;
}
