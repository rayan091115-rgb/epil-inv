# Inventaire

Inventaire du matériel informatique d'une section de BTS CIEL : des PC ouverts, démontés et remontés toute l'année, dont il faut savoir ce qu'il y a encore dedans.

![Vue d'ensemble](docs/vue-ensemble.png)

## Ce que fait l'application

- **Pièces relevées poste par poste** : processeur, mémoire, disque, alimentation, système, adresse MAC. Une pièce absente apparaît en pointillés, et le poste rejoint la liste « À traiter ».
- **Audit de salle** : on scanne les étiquettes QR d'une salle, la liste attendue se coche et l'export dit ce qui manque ou vient d'ailleurs.
- **Étiquettes QR** à imprimer en planche A4. Chaque étiquette ouvre la fiche du poste.
- **Import et export CSV**, historique des pannes et des scans, photos, comptes et rôles.
- **Reconnaissance d'un appareil à la caméra** : détection dans le navigateur, lecture de la marque et du numéro de série avec Gemini (clé nécessaire).

![Audit de salle](docs/audit.jpg)

## Essayer sans compte

```sh
npm install
VITE_DEMO=1 npm run dev
```

Le mode démonstration remplace Supabase par des données fictives, en mémoire. Rien n'est enregistré.

## Avec Supabase

Copier `.env.example` vers `.env`, remplir l'adresse et la clé publique du projet, puis suivre [INSTALLATION.md](INSTALLATION.md). Les migrations sont dans `supabase/migrations`.

## Technique

React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, Supabase (PostgreSQL, authentification, stockage). Projet commencé avec Lovable, puis repris dans le code.
