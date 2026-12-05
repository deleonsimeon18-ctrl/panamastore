# PanamaStore: login con Discord y menú de dueño

## Qué hay en la carpeta
- `public/index.html`: la tienda.
- `netlify/functions/`: el login con Discord, la sesión y el guardado de recursos.
- Los recursos y sus imágenes se guardan en **Netlify Blobs**, que viene incluido en Netlify. No necesitas otra base de datos.

## 1. Crear la app en Discord
1. Entra a https://discord.com/developers/applications y pulsa **New Application**. Ponle de nombre PanamaStore.
2. En **OAuth2**, copia el **Client ID** y pulsa **Reset Secret** para copiar el **Client Secret**.
3. En **OAuth2 → Redirects**, agrega exactamente esta dirección:
   `https://TU-SITIO.netlify.app/api/callback`
   (cambia TU-SITIO por el nombre de tu sitio en Netlify).

## 2. Tu ID de Discord
En Discord, ve a Ajustes → Avanzado → activa **Modo desarrollador**. Después haz clic derecho en tu perfil y elige **Copiar ID de usuario**.

## 3. Subir a Netlify
Arrastrar la carpeta a Netlify **no sirve**, porque así no se instalan las funciones. Usa una de estas dos formas:
- **GitHub:** sube esta carpeta a un repositorio y en Netlify elige *Add new site → Import an existing project*.
- **Netlify CLI:** en esta carpeta ejecuta `npm install`, luego `npx netlify-cli deploy --prod`.

## 4. Variables de entorno
En Netlify ve a Site configuration → Environment variables y crea estas:

| Variable | Valor |
|---|---|
| `DISCORD_CLIENT_ID` | El Client ID de Discord |
| `DISCORD_CLIENT_SECRET` | El Client Secret de Discord (no lo compartas con nadie) |
| `OWNER_DISCORD_IDS` | Tu ID de Discord. Si hay varios dueños, sepáralos con coma |
| `SESSION_SECRET` | Un texto largo y aleatorio de 32 caracteres o más |
| `SITE_URL` | (Opcional) `https://TU-SITIO.netlify.app`, si usas un dominio propio |

Para generar el `SESSION_SECRET` puedes ejecutar:
`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

Después de crear las variables, vuelve a publicar el sitio: Deploys → Trigger deploy.

## Cómo funciona
- Cualquiera puede iniciar sesión con Discord, pero solo los IDs que pongas en `OWNER_DISCORD_IDS` ven el botón **Menú de dueño**.
- El servidor también comprueba que seas el dueño cada vez que guardas o borras, así que nadie puede publicar recursos aunque modifique la página.
- Desde el menú puedes publicar, editar y borrar recursos con nombre, categoría (Scripts o Packs de armas), precio, descripción, características, icono o imagen, y marcarlos como nuevos.
- La sesión dura 7 días.

## Licencias para tus scripts
En el menú de dueño, abajo, está **"Licencias de scripts"**:
1. Elige para qué script es, pon una nota del cliente (opcional) y pulsa **Crear clave**. Sale una clave tipo `PSTORE-XXXX-XXXX-XXXX`.
2. Copia la clave y mándasela al cliente.
3. El cliente la pega en el `config.lua` de su script (ejemplo en la carpeta `ejemplo-mta-licencia`) y pone la dirección de tu web.
4. Al arrancar, el script le pregunta a tu web si la clave vale para su servidor. La clave queda **ligada al primer servidor** que la use; si alguien la copia a otro servidor, se rechaza.
5. Desde la lista puedes **Anular** una clave (deja de funcionar) o **Soltar servidor** (si el cliente cambia de servidor y necesita reinstalar).

**Importante:** entrega siempre el script **compilado** (.luac) con tu PanamaCompiler. El archivo `licencia.lua` del ejemplo es el que debes compilar. Ninguna licencia es 100% imposible de quitar, pero compilada es mucho más difícil.
