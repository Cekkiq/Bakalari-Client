# Bakaláři Client

Neoficiální desktopová aplikace k Bakalářům. Rozvrh, známky, úkoly, zprávy a absence na jednom tmavém plátně — bez prohlížeče.

## Instalace

1. Stáhni `bakalari-client-2.0.0-setup.exe`.
2. Spusť instalátor a potvrď instalaci.
3. Aplikace se objeví na ploše i v nabídce Start.

Bez instalace můžeš spustit rovnou `Bakalari.exe` ze složky `dist/win-unpacked`.

## Přihlášení

1. Vyber město a školu.
2. Zadej stejné jméno a heslo jako na webu Bakalářů.
3. Účet se uloží. Příště stačí kliknout na uložený profil.

Heslo se ukládá šifrovaně v počítači. Tokeny zůstávají v hlavní části aplikace, okno je nikdy nevidí.

## Co umí

* **Dnes** — další hodina, zbytek dne, nové známky, otevřené úkoly a nepřečtené zprávy
* **Rozvrh** — týdenní přehled se změnami a detailem hodiny
* **Známky** — přehled podle předmětů, předvídač průměru a vysvědčení
* **Úkoly** — filtry, označení hotovo a přílohy
* **Zprávy** — přijaté, odeslané, nástěnka a stažení příloh
* **Absence** — denní historie i souhrn po předmětech
* **Akce a fond** — školní akce a třídní fond včetně pokynů k platbě
* **Nastavení** — úvodní obrazovka, interval obnovení, začátek týdne, účty a diagnostika

## Požadavky

* Windows 10 nebo 11
* Připojení k internetu
* Účet Bakaláři na škole, která má API v3

## Odinstalace

Odinstaluj **Bakalari** z Nastavení Windows → Aplikace, nebo přes odinstalační program v nabídce Start.

## Pro vývojáře

```bash
npm install
npm run dev
```

Windows instalátor:

```bash
npm run build:win
```

Hotový setup je ve složce `dist`.

## Upozornění

Neoficiální klient. Nesouvisí s Bakaláři software s.r.o. Bakaláři je jejich ochranná známka.
