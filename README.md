# Stock Banbo UA

Control de stock de Banbotoys UA: entradas, salidas, referencia automática (BTUA / SBTUA), historial y productos.

- **Astro 7** (página y servidor) · **Tailwind CSS 4** (estilos)
- **Vercel** (alojamiento) · **Supabase** (base de datos Postgres)
- Acceso solo con un **enlace con clave**. Sin la clave, la página no enseña nada.

---

## Puesta en marcha (30 minutos, una sola vez)

Necesitas 3 archivos:

| Archivo | Qué es |
| --- | --- |
| `stock-banbo-ua.zip` | Este proyecto. No lleva datos de clientes. |
| `01_esquema.sql` | Crea las tablas y la seguridad. También está en `supabase/`. |
| `02_datos.sql` | Los datos actuales: 70 productos y 240 movimientos. **Lleva nombres y teléfonos de clientes. No lo subas a GitHub.** |

### Parte 1 · Supabase

1. Entra en <https://supabase.com> y crea un proyecto.
   - Región: **Central EU (Frankfurt)**.
   - Si ves la opción **Data API**, déjala activada.
2. Abre **SQL Editor → New query**. Pega todo `01_esquema.sql`. Pulsa **Run**.
3. Abre otra **New query**. Pega todo `02_datos.sql`. Pulsa **Run**.
   - Abajo debe salir: `70 | 240 | 153` (productos, movimientos, unidades en stock).
4. Copia estos 2 valores. Los vas a pegar en Vercel:
   - **Project URL**: botón **Connect** (arriba). Es como `https://xxxx.supabase.co`.
   - **Secret key**: **Settings → API Keys**. Empieza por `sb_secret_`. Si no hay ninguna, créala.
5. Abre **Table Editor → accesos**. Copia el valor de la columna **token**. Es la clave de tu enlace.

### Parte 2 · Vercel

1. Entra en <https://vercel.com> con tu cuenta.
2. Abre <https://vercel.com/drop>. Arrastra `stock-banbo-ua.zip`. Escribe un nombre de proyecto. Pulsa **Deploy**.
3. En el proyecto, abre **Settings → Environment Variables**. Añade estas 2 variables:

   | Nombre | Valor |
   | --- | --- |
   | `SUPABASE_URL` | la Project URL |
   | `SUPABASE_SECRET_KEY` | la Secret key |

4. Abre **Deployments**. En el último, pulsa **⋯ → Redeploy**. Sin este paso, las variables no se usan.
5. Tu enlace es: `https://TU-PROYECTO.vercel.app/?k=TOKEN`

Si la página dice «La app no puede conectar con la base de datos», revisa los pasos 3 y 4.

> **Plan de Vercel.** El plan gratis (Hobby) es solo para uso personal. Para una empresa, Vercel pide el plan Pro.
> **Plan de Supabase.** El plan gratis pausa el proyecto después de 1 semana sin uso y no hace copias de seguridad automáticas.

---

## Uso diario

### Dar acceso a otra persona
1. Supabase → **Table Editor → accesos → Insert row**.
2. Escribe solo el **nombre** de la persona. Guarda. Supabase crea el token.
3. Su enlace es `https://TU-PROYECTO.vercel.app/?k=` + su token.

Cada movimiento guarda el **nombre del enlace** que lo registró. Por eso conviene un enlace por persona.

### Quitar el acceso
Pon **activo = false** en su fila. El enlace deja de funcionar en 1 minuto como máximo.

### Cosas que debes saber
- El enlace es la llave. Quien lo recibe, entra. Si un enlace se reenvía o se pierde, desactívalo y crea otro.
- Después de abrir el enlace, la dirección queda limpia (sin la clave). El dispositivo recuerda el acceso 180 días.
- Para compartir la app, envía el **enlace completo con `?k=`**. La dirección de la barra del navegador no sirve.
- El botón **Salir** borra el acceso en ese dispositivo.
- Varias personas pueden trabajar a la vez. Los cambios de los demás aparecen en unos 6 segundos.

### Ver y tocar los datos en Supabase
- **stock_actual** (vista): stock de cada producto.
- **productos**, **movimientos**: puedes corregir un dato a mano. La app lo recoge sola.
- No cambies la columna `rev`. No borres movimientos: usa **Anular** en la app.
- Copia de seguridad: en la app, **Historial → Exportar CSV**. En Supabase, cada tabla tiene **Export**.

---

## Cómo está hecho

```
src/
  pages/
    index.astro          La página de la app
    acceso.astro         Lo que ve quien entra sin clave
    salir.ts             Botón Salir
    api/                 Lo único que habla con la base de datos
      sync.ts            Qué ha cambiado desde la última vez
      movimientos.ts     Registrar una entrada o una salida
      anular.ts          Anular una línea
      envio.ts           Transporte y tracking de un pedido
      productos.ts       Crear o editar un producto
  components/            Trozos de la página (cabecera, stock, formularios, listas)
  scripts/
    app.js               Lógica de pantalla: tablas, formularios, cálculo del stock
    datos.js             Pide los datos a /api y pregunta por cambios
    reglas.js            Reglas comunes al navegador y al servidor
  lib/                   Código del servidor: Supabase, clave del enlace, validación
  middleware.ts          Comprueba la clave antes de cada página y de cada /api
  styles/global.css      Tailwind: colores de marca, base y componentes
supabase/01_esquema.sql  Tablas, funciones y seguridad
public/img/              Fotos de producto: <id del producto>.webp
```

### Datos
- El stock no se guarda como número. Se calcula: entradas − salidas de las líneas no anuladas.
- La referencia (BTUA0135, SBTUA0003…) la pone la base de datos al guardar. Dos personas a la vez nunca reciben el mismo número.
- Anular no borra: marca la línea y guarda quién la anuló.

### Seguridad
- El navegador nunca habla con Supabase. Habla con `/api`, que comprueba la clave del enlace.
- La **secret key** está solo en Vercel. No está en el código ni llega al navegador.
- Las tablas tienen RLS activado y sin políticas: la clave pública de Supabase no puede leer ni escribir.
- La clave del enlace viaja una vez en la dirección. Después se guarda en una cookie que el JavaScript no puede leer.
- La página pide a los buscadores que no la indexen.

### Estilos (Tailwind)
- `@theme` en `global.css`: colores y fuente. Generan utilidades como `bg-brand` o `text-mut`. El modo oscuro es automático.
- Maquetación de cada pantalla: utilidades de Tailwind en los `.astro`.
- Piezas que dibuja el JavaScript (filas, etiquetas, buscador): clases en `global.css` hechas con `@apply`.

---

## Cambiar la app

### Publicar una versión nueva
En Vercel, abre el proyecto y arrastra encima la carpeta del proyecto (o el .zip). Vercel publica la versión nueva. Las variables y los datos no cambian.

### Añadir la foto de un producto
Copia el archivo en `public/img/` con el nombre del id del producto, por ejemplo `83781.webp` (128 × 128 px). Publica otra vez.

### Probar en tu ordenador
Necesitas Node.js 22.
```
npm install
cp .env.example .env      # y escribe dentro tus 2 valores de Supabase
npm run dev
```
Abre `http://localhost:4321/?k=TOKEN`.

`npm install` muestra avisos de `npm audit`. Son de herramientas de compilación (svgo, path-to-regexp, tar). No forman parte de lo que se ejecuta en Vercel.

---

## Qué se ha probado y qué no

Probado con Postgres 16 y un emulador local de la API de Supabase:
- 68 comprobaciones de la base de datos: permisos, numeración con 12 guardados a la vez, anular, envío, sincronización.
- 65 comprobaciones en navegador: entradas, salidas, fecha manual, anular, envío, productos, idioma, CSV, móvil, 2 personas a la vez, reintentos sin duplicados, enlace desactivado, caída de la base de datos.
- Compilación para Vercel sin errores.

No probado: el despliegue real en Vercel ni la conexión a un proyecto real de Supabase. Eso ocurre la primera vez que sigas esta guía.
