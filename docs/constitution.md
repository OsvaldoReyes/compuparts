# Constitución — CompuParts

Principios innegociables. Toda spec, plan y tarea debe cumplirlos.

1. **Stack fijo**: backend en Node.js + Express + MongoDB (Mongoose); frontend
   en React creado con Vite. No se agregan frameworks ni bases de datos
   distintas sin actualizar antes esta constitución y el plan.
2. **La spec manda**: ningún comportamiento se implementa si no está en la
   spec activa de `specs/`. Si falta una decisión, se detiene el trabajo y se
   pregunta; la respuesta se documenta en la spec antes de programar.
3. **Capas separadas**: el frontend solo habla con el backend a través de la
   API. En el backend, las rutas, los controladores, los middlewares y los
   modelos viven en módulos distintos.
4. **Seguridad por defecto**: las contraseñas se guardan solo con hash
   (bcrypt); toda ruta privada pasa por un middleware que **verifica** la firma
   y la expiración del JWT; los secretos viven en `.env`, que nunca se sube al
   repositorio (solo `.env.example` sin valores reales).
5. **Pruebas como puerta**: cada RF tiene al menos una prueba que lo
   demuestra. Una tarea no está terminada con pruebas en rojo.
6. **Trazabilidad**: cada tarea de `tasks.md` tiene su tarea en Jira; cada
   rama y commit menciona la clave de Jira (ej. `CP-12`) y la tarea (`T5`).
   Se integra a `master` solo mediante Pull Request revisado.
7. **Idioma y codificación**: código e identificadores en inglés; mensajes
   al usuario, commits y documentación en español latinoamericano (es-MX).
   Todo en UTF-8.
