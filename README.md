# Pantry

A shared household list: what's needed, what's done, and a catalog of common items.

## Setup

1. Create a Supabase project. Open the SQL editor and run `supabase/schema.sql`.
2. In Supabase, go to Authentication → Sign In / Providers and turn on **Allow anonymous sign-ins**.
3. Copy `.env.example` to `.env` and add your Supabase project URL and **publishable** key. Never put a secret key in the app.
4. Install and run:
   ```sh
   yarn install
   yarn expo start
   ```
5. Open **Expo Go** on your phone and scan the QR code.

## Image search setup

Image search uses the Openverse API through a Supabase Edge Function. Deploy it to the same Supabase project:

```sh
supabase functions deploy search-item-images
```

For an existing database, apply the migration in `supabase/migrations/20261205000000_catalog_image_attribution.sql` (or run its SQL in the Supabase SQL editor). New projects already get the column from `supabase/schema.sql`.

Search results are selected explicitly. The chosen image is copied into the household's `item-images` Storage bucket, so the app does not depend on the original host continuing to serve it. Creator, source, and license metadata are stored with the catalog item. Images are sourced from Openverse; review the individual license and attribution before reuse. Local photo selection remains available.

## Usage

- Each device signs in anonymously. Create a household, or join one with its invite code.
- **List**: search the catalog and tap to add, or long-press a catalog tile and drop it on the list. Long-press a Needed row to reorder. Quick add creates a one-time item. Tap the circle to check off, × to remove. Undo lasts four seconds.
- **Catalog**: create, edit, and delete items with a name, default quantity, and photo. Photos need a connection.
- **Invite**: share the code from the app. The owner can replace it with New code.
- **Offline**: changes are saved on the device and sent when you reconnect. Image search and image uploads require a connection.

## Security

Row Level Security in `supabase/schema.sql` limits each household's data to its members. The app must only ever use the publishable key. Never expose a Supabase secret/service-role key in the app or repository.
