# Schulio – Starterprojekt

Schulio ist ein responsives PWA-Frontend als erster Prototyp für eine Schulplattform.

## Lokal testen
Öffne `index.html` im Browser. Für PWA-/Service-Worker-Funktionen muss die Seite über HTTPS oder localhost laufen.

## Demo-Hinweis
Dies ist zunächst ein Frontend-Prototyp:
- Schulantrag wird im Browser lokal gespeichert.
- Demo-Anmeldung akzeptiert beliebige E-Mail/Passwort-Kombinationen.
- E-Mail mit `admin` im Namen zeigt die Management-Demo.
- E-Mail mit `lehrer` im Namen zeigt die Lehrer-Demo.
- Andere E-Mails zeigen Schüler-Demo.
- Die Antragsverwaltung ist nur lokal und nicht sicher.

**Noch nicht produktionsbereit:** echte Authentifizierung, Datenbank, Rollen-/Rechteprüfung auf dem Server, Mandantentrennung, E-Mail-Versand, Dateispeicher und echte Module fehlen.

## Nächster Schritt
Supabase-Projekt erstellen und Auth, PostgreSQL, Row Level Security (RLS) und Storage einrichten. Danach wird die Demo-Anmeldung durch echte Konten ersetzt. Keine echten Schülerdaten in diese Demo eingeben.
