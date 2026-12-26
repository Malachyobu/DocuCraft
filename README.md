# DocuCraft

A responsive document studio for creating invoices, quotations and receipts.

## Features
- Create and edit invoices, quotations and receipts
- Live A4 preview with automatic subtotal, discount, tax and total calculations
- Export documents as PDF and print-ready output
- Track draft, sent, paid and overdue statuses
- Search document history and mark invoices as paid
- Saves documents in the browser using localStorage

## Run locally
1. Install Node.js 18 or newer.
2. Extract this folder.
3. Run `npm install`
4. Run `npm run dev`
5. Open the local URL shown by Vite.

## Deploy to Vercel
1. Push this project to a GitHub repository.
2. Import the repository at https://vercel.com/new
3. Framework preset: Vite
4. Build command: `npm run build`
5. Output directory: `dist`
6. Deploy.

`vercel.json` includes a single-page-app rewrite.

## Important
This starter is frontend-only. Documents are stored in the current browser on the current device. They are not synchronised across devices and there is no account login or cloud database yet. Add a backend/database before using it as a multi-user production system.
