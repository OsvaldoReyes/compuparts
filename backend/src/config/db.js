import dns from 'node:dns';
import mongoose from 'mongoose';

// En algunas redes de Windows el DNS local no responde las consultas SRV que usa
// mongodb+srv:// (error querySrv ECONNREFUSED). Si se define DNS_SERVERS en el .env
// (por ejemplo DNS_SERVERS=8.8.8.8,1.1.1.1), se usan esos servidores DNS.
function useCustomDnsServers() {
  const servers = (process.env.DNS_SERVERS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (servers.length > 0) dns.setServers(servers);
}

// Conecta a MongoDB. Nunca imprime la URI, porque contiene usuario y contraseña.
export async function connectDb(uri) {
  useCustomDnsServers();
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  const { host, name } = mongoose.connection;
  console.log(`MongoDB conectado: ${host}/${name}`);
}

export async function disconnectDb() {
  await mongoose.disconnect();
}
