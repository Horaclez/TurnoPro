# Servidor de retransmision de TurnoPro EU

Reenvia mensajes cifrados de extremo a extremo entre los dispositivos de una sesion. No puede leer los datos
(la clave sale del codigo de la sesion y nunca llega al servidor). No usa base de datos ni dependencias.

## Que guarda
- En memoria, solo texto cifrado del ultimo estado de cada paciente, para que un dispositivo que se une despues pueda ponerse al dia.
- Se borra solo 16 horas despues de la ultima actividad, o al reiniciar el servidor.
- Maximo 8 dispositivos por sesion.

## Opcion A: en la nube (la mas simple)
Cualquier servicio que ejecute Node.js y entregue HTTPS, por ejemplo Render, Railway o Fly.io:
1. Crea un servicio web desde tu repositorio de GitHub.
2. Directorio raiz: `server`. Comando de inicio: `npm start`.
3. Copia la direccion https que te entrega y pegala en la app, en Herramientas -> Vincular dispositivos.
Nota: en planes gratuitos el servicio puede dormirse tras un rato sin uso; la primera conexion tarda unos segundos.

## Opcion B: en la red del hospital (solo Windows/Electron)
En un computador con Node.js: `node server/relay.js` (puerto 8787, o variable `PORT`).
La direccion seria `http://IP-DEL-COMPUTADOR:8787`. Android exige HTTPS, asi que esta opcion no sirve para celulares sin un certificado.

## Seguridad
- Quien conozca el codigo de 16 caracteres puede unirse: compartelo solo con tus colegas y no lo publiques.
- El servidor no tiene limite de peticiones por IP: no lo expongas a internet sin un proxy con proteccion (por ejemplo Cloudflare) si va a quedar abierto mucho tiempo.
- Consulta a tu institucion sobre proteccion de datos antes de usar datos reales de pacientes.
