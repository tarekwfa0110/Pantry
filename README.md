# Pantry

A shared household list: what's needed, what's done, and a catalog of common items.

## Setup

1. In Supabase, create a project. Open the SQL editor and run `supabase/schema.sql`.
2. In Supabase, go to Authentication → Sign In / Providers and turn on **Allow anonymous sign-ins**.
3. Put your project URL and **publishable** key in `.env` (already filled in here). Never put the secret key in the app.
4. Install and run:
   ```
   yarn install
   yarn expo start
   ```
5. Open **Expo Go** on your phone and scan the QR code.

## Usage

- Each device signs in anonymously. Create a household, or join one with its invite code.
- **List**: search the catalog and tap to add, or long-press a catalog tile and drop it on the list. Long-press a Needed row to reorder. Quick add creates a one-time item. Tap the circle to check off, × to remove. Undo lasts four seconds.
- **Catalog**: create, edit, and delete items with a name, default quantity, and photo. Photos need a connection.
- **Invite**: share the code from the app. The owner can replace it with New code.
- **Offline**: changes are saved on the device and sent when you reconnect.

## Security

Row Level Security in `supabase/schema.sql` limits each household's data to its members. The app must only ever use the publishable key.
