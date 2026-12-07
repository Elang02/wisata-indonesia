const http = require("node:http");
const path = require("node:path");
const { createStore } = require("./src/data/store");
const { createHandler } = require("./src/http/app");

const port = Number(process.env.PORT || 4174);
const store = createStore();
const publicDir = path.join(__dirname, "public");
const server = http.createServer(createHandler({ store, publicDir }));

server.listen(port, () => {
  console.log(`Squad 2 reservation demo running at http://localhost:${port}`);
  console.log(`Checkout simulation: http://localhost:${port}/checkout`);
});
