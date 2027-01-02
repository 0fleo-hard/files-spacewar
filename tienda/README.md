# Publicar en Google Play

- [`ficha.md`](ficha.md): nombre, descripciones e imágenes.
- [`respuestas.md`](respuestas.md): respuestas para los formularios.
- [`privacidad.html`](privacidad.html): política de privacidad.

## Antes de empezar

- [ ] Decidir quién es titular de la cuenta y crearla en Play Console.
- [x] Confirmar que la imagen del planeta se puede usar en un juego publicado:
      son fotos de la NASA (ver [LICENCIAS.md](../LICENCIAS.md)).
- [ ] Confirmar el identificador `com.fleohard.guerraespacial3d`: después no se
      puede cambiar.
- [ ] Rellenar lo marcado como PENDIENTE en `ficha.md` y `privacidad.html`, y
      publicar la política en una dirección web abierta a todo el mundo.
- [x] Poner la ficha, las respuestas y la privacidad al día con la versión 1.8.1.

## Crear la clave de firma (una sola vez)

La crea quien vaya a guardarla. Hacen falta Node.js y Git. Desde la carpeta del
repositorio, con una carpeta de destino que ya exista **fuera** de él:

```powershell
node android/crear-clave.js C:\Claves\guerra-espacial.p12
```

Pide una contraseña nueva. Guarda el archivo y la contraseña en dos sitios
seguros, y no los envíes por chat ni por correo.

Después se guardan como secretos del repositorio, con una cuenta de GitHub que
lo administre:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\Claves\guerra-espacial.p12")) | gh secret set ANDROID_CLAVE
```

```powershell
gh secret set ANDROID_CLAVE_CONTRASENA
```

## Generar el paquete

En GitHub, **Actions → Google Play → Run workflow**, en la rama `SPACEWAR-GAME`.
Al terminar deja un `.aab`:

- `…-firmado.aab`: es el que se sube a Play Console.
- `…-sin-firmar.aab`: faltan los secretos. Solo sirve para comprobar que se
  genera bien.

Cada paquete que se sube necesita un número de versión mayor que el anterior.

## Publicar

1. En Play Console, crear la aplicación y rellenar la ficha y los formularios.
2. Subir el `.aab` a **prueba interna** e instalarlo en un móvil desde Google
   Play. Este paquete va optimizado y es distinto de la app de prueba.
3. Pasarlo a **prueba cerrada**. Una cuenta personal nueva necesita 12 personas
   apuntadas durante 14 días seguidos; mejor invitar a unas 15.
4. Pedir el acceso a producción y publicar.
