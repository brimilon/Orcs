# ⚔️ Mazmorras & Meeples

Un *dungeon crawler* 3D para navegador construido con **PlayCanvas** (vía la
integración oficial [`@playcanvas/react`](https://playcanvas-react.vercel.app/)),
**React 19**, **TypeScript** y **Vite**. Es una adaptación libre de las
mecánicas de los juegos de mesa de mazmorras con baraja de salones: eliges 2
héroes, los equipas, e invades una mazmorra generada como una baraja de cartas
donde cada salón esconde un evento aleatorio.

## Cómo jugar

```bash
npm install
npm run dev      # abre http://localhost:5173
```

1. **Elige 2 héroes** (Guerrero, Maga, Pícaro o Clériga) y su arma y armadura
   iniciales.
2. **Avanza salón a salón.** Al entrar en cada salón se revela su carta y ocurre
   uno de estos eventos:
   - **Nada** (lo más probable): polvo y ecos.
   - **Monstruo**: combate por turnos con tiradas de d6. Ataca, defiéndete o usa
     objetos de la bolsa.
   - **Sala de prueba**: una tirada de característica (Fuerza, Magia, Agilidad o
     Sabiduría — cada clase brilla en la suya). El éxito da a elegir una
     recompensa de la tabla de botín de esa sala.
   - **Trampa**: un héroe al azar debe superar una tirada o sufrir daño. Algunos
     abalorios anulan trampas.
3. Al final de la baraja espera **el Señor de la Cripta**. Derrótalo para ganar.

## Arquitectura

```
src/
├── game/            Lógica pura de juego (sin render)
│   ├── types.ts     Tipos centrales: stats, efectos, héroes, salones, fases
│   ├── items.ts     Catálogo de objetos por composición de efectos
│   ├── heroes.ts    Clases jugables
│   ├── monsters.ts  Bestiario y jefe final
│   ├── dungeon.ts   Baraja de salones, pruebas, trampas y camino en rejilla
│   ├── logic.ts     Cálculos derivados (stats con equipo, tiradas)
│   └── reducer.ts   Máquina de estados del juego (useReducer)
├── scene/           Escena 3D (@playcanvas/react)
│   ├── DungeonScene.tsx  Composición: luz, cámara, salones, fichas
│   ├── RoomModel.tsx     Salón: muros con puertas, antorchas, decoración
│   ├── HeroToken.tsx     Modelos low-poly de héroes por primitivas
│   ├── MonsterToken.tsx  Modelos low-poly de monstruos por primitivas
│   ├── CameraRig.tsx     Cámara isométrica con seguimiento suave
│   └── Atmosphere.tsx    Luz ambiente y niebla
└── ui/              Interfaz DOM superpuesta al lienzo
    ├── HeroSelect.tsx    Selección de héroes y equipo
    ├── HUD.tsx           Paneles de héroe, oro, progreso
    ├── EventPanel.tsx    Combate, pruebas, trampas, botín, final
    └── LogPanel.tsx      Crónica de la aventura
```

### Crear objetos nuevos (composición de efectos)

Los objetos se definen componiendo **instancias de efectos** en
`src/game/items.ts`. No hace falta tocar la lógica del juego:

```ts
defineItem('cuchillo-vampirico', 'Cuchillo vampírico', '🗡️', 'arma', [
  fx.weapon('agilidad', 2),   // ataca con Agilidad, daño 2
  fx.stat('agilidad', 1),     // +1 Agilidad mientras esté equipado
  fx.maxHp(2),                // +2 de vida máxima
])
```

Efectos disponibles: `stat`, `weapon`, `armor`, `luck`, `maxHp`, `heal`,
`bomb`, `sharpen`, `trapWard`, `reroll`. Para un comportamiento nuevo, añade
una variante al union `ItemEffect` en `types.ts` y trátala donde aplique
(`logic.ts` para pasivos, `reducer.ts` para consumibles).

Los monstruos, héroes, pruebas y trampas también son datos declarativos en sus
respectivos catálogos: añadir uno nuevo es añadir una entrada.

## Notas técnicas

- **PlayCanvas + React**: se usa la librería oficial `@playcanvas/react`
  (componentes `<Application>`, `<Entity>`, `<Render>`, `<Camera>`, `<Light>` y
  hooks `useMaterial` / `useAppEvent`), que es la vía recomendada por PlayCanvas
  para proyectos React.
- **`playcanvas` está fijado a `2.11.8`** (sin `^`): `@playcanvas/react@0.11.5`
  declara compatibilidad con `^2.11.8`, pero los engine `2.20.x` rompen su
  "null application" interna (`getBoundingClientRect` sobre un canvas
  simulado). Antes de subir el engine, comprueba que la app arranque.
- Los modelos 3D (salones, héroes, monstruos, decoración) son procedurales,
  compuestos con primitivas del engine — no hay assets binarios.
- `StrictMode` está desactivado a propósito: el reducer tira dados
  (`Math.random`) y la doble invocación de desarrollo duplicaría tiradas.

## Scripts

- `npm run dev` — servidor de desarrollo
- `npm run build` — chequeo de tipos + build de producción en `dist/`
- `npm run preview` — sirve el build de producción
- `npm run lint` — oxlint
