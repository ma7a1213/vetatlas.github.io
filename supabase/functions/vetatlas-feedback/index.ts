import { createFeedbackHandler } from './handler.mjs';
Deno.serve(createFeedbackHandler(Deno.env.toObject(), fetch, 'admin'));
