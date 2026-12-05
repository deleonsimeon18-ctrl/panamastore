-- ============================================================
--  COMPROBACIÓN DE LICENCIA  ·  PanamaStore / PanamaCod
--  Entrega este archivo COMPILADO (.luac) con tu PanamaCompiler.
--  Mientras la licencia no se confirme, LICENCIA_OK es false
--  y tu script no debe hacer nada.
-- ============================================================

LICENCIA_OK = false

-- Serial propio del servidor. Se crea una sola vez y se guarda en la carpeta
-- del recurso, para ligar la clave a este servidor.
local function obtenerSerial()
    local ruta = "serial.dat"
    if fileExists(ruta) then
        local f = fileOpen(ruta, true)
        local s = fileRead(f, 64)
        fileClose(f)
        if s and #s > 0 then return s end
    end
    local nuevo = md5(tostring(getTickCount()) .. tostring(math.random(1, 1e9)) .. getResourceName(resource))
    local f = fileCreate(ruta)
    fileWrite(f, nuevo)
    fileClose(f)
    return nuevo
end

local function urlCodificar(texto)
    return (texto:gsub("[^%w%-]", function(c)
        return string.format("%%%02X", string.byte(c))
    end))
end

local function verificar()
    if LICENCIA_CLAVE == "PSTORE-XXXX-XXXX-XXXX" or LICENCIA_CLAVE == "" then
        outputServerLog("[PanamaStore] Falta poner la clave de licencia en config.lua")
        return
    end

    local serial = obtenerSerial()
    local url = LICENCIA_URL .. "/api/licencia?key=" .. urlCodificar(LICENCIA_CLAVE) .. "&serial=" .. urlCodificar(serial)

    fetchRemote(url, function(data, info)
        -- info.success en MTA 1.6; en versiones viejas el 2º valor es el código de error
        local ok = (type(info) == "table" and info.success) or (info == "success")
        if not ok then
            outputServerLog("[PanamaStore] No se pudo contactar el servidor de licencias. Reintentando en 60s...")
            setTimer(verificar, 60000, 1)
            return
        end

        local resp = fromJSON(data) or fromJSON("[" .. tostring(data) .. "]")
        if resp and resp.ok then
            LICENCIA_OK = true
            outputServerLog("[PanamaStore] Licencia válida. Script activado: " .. tostring(resp.producto or ""))
            triggerEvent("onLicenciaValida", resourceRoot)
        else
            local motivo = (resp and resp.error) or "desconocido"
            outputServerLog("[PanamaStore] LICENCIA NO VÁLIDA (" .. motivo .. "). El script no se iniciará.")
        end
    end)
end

addEventHandler("onResourceStart", resourceRoot, function()
    -- pequeña espera para que la red esté lista
    setTimer(verificar, 3000, 1)
end)
