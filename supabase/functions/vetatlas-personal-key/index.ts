import { createPersonalKeyHandler } from './handler.mjs';
Deno.serve(createPersonalKeyHandler(Deno.env.toObject()));
