const test = require("node:test");
const assert = require("node:assert/strict");
const app = require("./server");

test("GET /api/ping returns a successful health check", async () => {
  const server = app.listen(0, "127.0.0.1");

  try {
    await new Promise((resolve) => server.once("listening", resolve));

    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/api/ping`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body, {
      message: "EventSpark server responds correctly!",
    });
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});

test("GET /api/events/:id returns 404 for a missing event", async () => {
  const server = app.listen(0, "127.0.0.1");

  try {
    await new Promise((resolve) => server.once("listening", resolve));

    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/events/999999999`,
    );
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.error, "Event not found.");
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
