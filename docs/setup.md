# curricoolah

All-in-one-Jobsuche: passende Stellen finden, Anschreiben und Lebenslauf pro Stelle mit Claude, Bewerbungen verfolgen, Interviews vorbereiten.

- Produkt: [docs/product-brief.md](docs/product-brief.md)
- Plan: [docs/roadmap.md](docs/roadmap.md)
- Entscheidungen: [docs/decision-log.md](docs/decision-log.md)

## Lokal starten

```bash
cp .env.example .env.local   # Supabase-URL + Publishable Key, Anthropic-Key eintragen
npm install
npm run dev
```

Datenbank: `supabase/migrations/*.sql` der Reihe nach im Supabase SQL Editor ausführen.
