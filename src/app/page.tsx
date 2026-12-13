import Link from "next/link";

export default function Home() {
  return (
    <main className="welcome-page">
      <div className="welcome-frame">
        <span className="eyebrow">UNA CELEBRACIÓN PARA RECORDAR</span>
        <div className="welcome-flower" aria-hidden="true">✳</div>
        <h1>El amor merece<br /><em>ser celebrado.</em></h1>
        <p>Una invitación creada con cariño, para compartir un día inolvidable con las personas que más queremos.</p>
        <Link className="button button-dark" href="/i/familia-garcia">Abrir invitación <span aria-hidden="true">↗</span></Link>
        <Link className="welcome-admin" href="/admin">Acceso para organizadores</Link>
        <div className="welcome-bottom">CON AMOR, LAURA &amp; MATEO</div>
      </div>
    </main>
  );
}
