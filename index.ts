import { createServer } from 'node:http';
import { createConnection } from 'node:net';
import { networkInterfaces } from 'node:os';

const portArgIdx = process.argv.findIndex((v) => v.match(/[0-9]{4,5}/));
if (portArgIdx === -1) {
  console.error('\nYou need to include a port number to run the API on.')
  console.error('e.g. "echo-api 3000"\n')
  process.exit(1);
}

const port = parseInt(process.argv.at(portArgIdx)!);

const checkPort = (port: number): Promise<boolean> => {
  return new Promise((resolve) => {
    const socket = createConnection({ port: port }, () => {
      socket.destroy();
      resolve(true); // Port is in use
    });

    socket.on('error', () => {
      resolve(false); // Port is available
    });
  });
};

const isPortInUse = await checkPort(port);
if (isPortInUse) {
  console.error(`\nPort ${port} is already in use. Please choose a different port.\n`);
  process.exit(1);
}

const server = createServer((req, res) => {
  if (req.method === 'POST') {
    let body = '';

    req.on('data', chunk => {
      body += chunk.toString();
    });

    req.on('end', () => {
      console.log('Request received:')
      try {
        const parsed = JSON.parse(body);
        console.log(parsed);
      } catch {
        console.log(body);
      }
      console.log('\n');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(body);
    });
  } else {
    res.writeHead(405, { 'Content-Type': 'text/plain' });
    res.end('Method Not Allowed');
  }
});

server.listen(port, () => {
  const addresses = [];
  const interfaces = networkInterfaces();
  for (const interfaceName in interfaces) {
    for (const iface of interfaces[interfaceName] ?? []) {
      if (!iface.internal && iface.family === 'IPv4') {
        addresses.push(iface.address);
      }
    }
  }
  console.log('Server running on:');
  addresses.forEach(addr => console.log(`  http://${addr}:${port}`));
  console.log(`  http://localhost:${port}`);
  console.log('\n');
});