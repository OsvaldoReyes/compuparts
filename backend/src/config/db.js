import mongoose from 'mongoose';

// Conecta a MongoDB. Nunca imprime la URI, porque contiene usuario y contraseña.
export async function connectDb(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  const { host, name } = mongoose.connection;
  console.log(`MongoDB conectado: ${host}/${name}`);
}

export async function disconnectDb() {
  await mongoose.disconnect();
}
