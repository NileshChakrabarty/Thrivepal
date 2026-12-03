// Clerk reads the session on every request so route handlers can call auth(). Nothing is blocked here: pages
// decide for themselves (the welcome page, the story and the about pages are open to everyone), and every data
// route checks the user itself (lib/server/session.ts).
import { clerkMiddleware } from '@clerk/nextjs/server';

export default clerkMiddleware();

export const config = {
  matcher: [
    // Skip Next.js internals and static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|onnx|wasm|tflite|task|binarypb)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};
