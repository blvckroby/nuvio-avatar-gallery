# Nuvio Avatar Gallery

Catalogo pubblico di avatar con ricerca, categorie, anteprima, copia URL, proposte community e moderazione amministrativa.

## Avvio locale

1. Installa Node.js 20 o superiore.
2. Estrai il progetto e apri la cartella nel terminale.
3. Esegui:

```bash
npm install
npm run dev
```

Apri l'indirizzo mostrato da Vite.

## Modalità demo e produzione

Senza variabili Supabase il sito funziona in modalità demo: i dati vengono salvati nel browser tramite `localStorage`. Questa modalità è utile per provare interfaccia e flussi, ma non condivide i dati tra visitatori e non è adatta alla pubblicazione come servizio community. Nel pannello Admin puoi usare credenziali qualsiasi non vuote per simulare l'accesso; le modifiche restano solo nel browser.

Per la versione pubblica:

1. Crea un progetto Supabase.
2. Apri SQL Editor e incolla `supabase/schema.sql`.
3. Crea un bucket Storage pubblico chiamato `avatars`.
4. Copia `.env.example` in `.env` e inserisci URL e chiave anonima Supabase.
5. In Supabase > Authentication > Users crea il tuo utente amministratore.
6. In SQL Editor esegui, sostituendo l'indirizzo:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'TUO-EMAIL');
```

7. Avvia `npm run build` e pubblica su Vercel collegando la repository o caricando il progetto. Inserisci le stesse variabili `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` nelle Environment Variables di Vercel.

## Pannello amministratore

Apri `/` e usa il pulsante Admin. In produzione accedi con l'utente Supabase a cui hai assegnato il ruolo `admin`. Le operazioni di approvazione sono protette da Row Level Security.

## Note importanti

- Le proposte degli utenti restano in attesa di approvazione.
- Gli URL esterni vengono accettati solo se HTTP/HTTPS; per la massima affidabilità è preferibile caricare il file nello Storage del progetto.
- Il link copiato è il link diretto all'immagine, non la pagina della galleria.
- Verifica sempre i requisiti del campo avatar della tua versione di Nuvio (formati, dimensioni e URL supportati).
- Non inserire mai la `service_role` key nel frontend. Usa esclusivamente la chiave anonima.
