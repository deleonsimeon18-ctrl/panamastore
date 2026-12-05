-- ============================================================
--  TU SCRIPT  ·  aquí va la lógica real del recurso
--  Solo debe arrancar cuando la licencia es válida.
-- ============================================================

local function iniciar()
    outputServerLog("[MiScript] Iniciado correctamente con licencia válida.")
    -- ===== Pon aquí todo lo que hace tu script =====
    -- por ejemplo: crear comandos, objetos, eventos, etc.
end

-- Opción A: esperar el evento que lanza licencia.lua cuando confirma la clave.
addEvent("onLicenciaValida", true)
addEventHandler("onLicenciaValida", resourceRoot, iniciar)

-- Opción B (alternativa): si prefieres revisar la variable tú mismo,
-- envuelve cada parte importante de tu script con:
--     if not LICENCIA_OK then return end
