
'use client';
// This page is now just a client-side entry point.
// The actual logic is in `s/[id]/page.tsx` to handle the dynamic segment,
// even though we are not using the `id` param anymore.

import ViewSecretPage from "./[id]/page";

export default function SecretBasePage() {
    return <ViewSecretPage />;
}
