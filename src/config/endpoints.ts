// Taken from the installed Firebase SDK; runtime Lab verification still required.
export const isAIEndpoint = (url: URL) =>
  /(^|\.)(firebasevertexai|firebaseai|generativelanguage|aiplatform)\.googleapis\.com$/.test(
    url.hostname,
  ) || url.pathname === '/__test_ai';
