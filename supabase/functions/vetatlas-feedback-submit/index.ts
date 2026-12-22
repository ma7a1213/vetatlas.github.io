import { createFeedbackHandler } from '../vetatlas-feedback/handler.mjs';
Deno.serve(createFeedbackHandler(Deno.env.toObject(), fetch, 'submit'));
