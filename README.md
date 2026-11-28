# Último Bus

La última noche de don Efraín como conductor de la ruta 14. Llueve en Santa Lucía de los Cerros, son las 11:10 de la noche y todavía queda gente esperando en los paraderos.

Un juego narrativo corto (20 a 30 minutos) en pixel art. Cada pasajero trae su propia noche encima, y lo que Efraín decida hacer con cada uno cambia cómo termina la vuelta. Hay cuatro finales.

**[Jugar en el navegador](https://jdmahecha1.github.io/ultimo-bus/)**: gratis, sin instalar nada, en PC o celular.

![El bus llegando a la Terminal Norte, con los compañeros esperando con una torta](docs/captura.png)

## Cómo se juega

- Clic, toque, Espacio o Enter para pasar el texto.
- Teclas 1, 2 y 3 (o clic) para decidir.
- La partida se guarda sola. Los finales que ya viste quedan en el menú.
- El reloj corre: cada desvío cuesta minutos, y no todo el mundo puede esperar.

## Cómo está hecho

- **Phaser 4 + TypeScript + Vite.**
- **El arte se dibuja en código:** la ciudad, el bus, los pasajeros y la lluvia. No hay imágenes.
- **El sonido también se genera en el navegador con Web Audio:**
  - la lluvia
  - el motor
  - la puerta neumática
  - una voz distinta para cada personaje
  - una guitarra sintetizada por cuerda pulsada para el pasillo de Ramiro y la música del final
- **La historia es un grafo de nodos en `src/historia`**, separado de la escena. Tiene pruebas que recorren miles de caminos al azar para comprobar que todos llegan a un final.
- **Pruebas de punta a punta con Playwright**, en escritorio y celular, que juegan la noche completa.

```bash
npm install
npm run dev        # servidor local
npm test           # pruebas de la historia
npm run test:e2e   # la noche completa en escritorio y celular
```

## Créditos

Historia, código, arte y sonido: toriikarii.

## Licencia

Todos los derechos reservados. Ver [LICENSE](LICENSE).
