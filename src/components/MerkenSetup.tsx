"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { CopyButton } from "@/components/ui";

/**
 * Merken-Knopf für die Lesezeichenleiste: öffnet /merken mit Link und Titel und schickt
 * den sichtbaren Seitentext hinterher (für Seiten mit Login wie LinkedIn).
 */
function bookmarklet(origin: string) {
  const js = `(()=>{const o=${JSON.stringify(origin)};const w=open(o+'/merken?url='+encodeURIComponent(location.href)+'&title='+encodeURIComponent(document.title));const t=String(getSelection()||'').trim()||document.body.innerText;const f=e=>{if(e.origin===o&&e.data==='curricoolah-ready'){w.postMessage({type:'curricoolah-job',text:t.slice(0,40000)},o);removeEventListener('message',f)}};addEventListener('message',f)})()`;
  return `javascript:${encodeURI(js)}`;
}

export function MerkenSetup() {
  const link = useRef<HTMLAnchorElement>(null);
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "",
  );
  // React blockiert javascript:-Links im JSX, deshalb direkt am Element setzen
  useEffect(() => {
    link.current?.setAttribute("href", bookmarklet(window.location.origin));
  }, []);

  return (
    <div className="flex flex-col gap-4 text-body">
      <section>
        <h4 className="mb-1 font-medium">Am Computer (Chrome, Safari)</h4>
        <p className="mb-2 text-muted">Zieh diesen Knopf in deine Lesezeichenleiste. Auf einer Anzeige draufklicken: curricoolah öffnet sich, liest die Stelle und bewertet sie. Funktioniert auch bei LinkedIn, weil der Text deiner geöffneten Seite mitgeschickt wird.</p>
        <a ref={link} onClick={(e) => e.preventDefault()} className="inline-flex h-9 cursor-grab items-center rounded-control bg-accent px-3 font-medium text-on-accent">
          ＋ curricoolah
        </a>
      </section>
      <section>
        <h4 className="mb-1 font-medium">Am iPhone (Teilen-Menü)</h4>
        <ol className="list-decimal pl-5 text-muted">
          <li>Kurzbefehle-App → ＋ → Name „curricoolah merken“.</li>
          <li>Oben „i“ → „Im Share-Sheet anzeigen“ an, Typ nur „URLs“ und „Safari-Webseiten“.</li>
          <li>Aktion „URL“ mit diesem Text, am Ende „Kurzbefehleingabe“ einsetzen:</li>
        </ol>
        <div className="my-2 flex items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded-control bg-surface-2 px-2 py-1 text-meta">{origin}/merken?url=</code>
          <CopyButton text={`${origin}/merken?url=`} />
        </div>
        <ol start={4} className="list-decimal pl-5 text-muted">
          <li>Aktion „URLs öffnen“ dahinter. Fertig: In Safari oder der LinkedIn-App auf Teilen → „curricoolah merken“.</li>
        </ol>
      </section>
    </div>
  );
}
