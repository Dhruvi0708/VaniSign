async function startPreview() {
  const { createServer } = await import('vite');
  const server = await createServer({
    root: __dirname,
    server: { host: '127.0.0.1', port: 4173, strictPort: true },
  });
  await server.listen();
  server.printUrls();
}

startPreview().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
