# ReCollect Waste

Muchas ciudades de Canadá y Estados Unidos (y algunas de Australia y del Reino
Unido) publican su calendario de recogida de basura, reciclaje y contenedor
verde a través de **ReCollect**: el «calendario de recogida» o el asistente de
residuos de su sitio web, la aplicación de la ciudad. Esta integración lee ese
calendario para su dirección y lo lleva a Gladys: el próximo día de recogida,
los días restantes, los residuos recogidos, un recordatorio la víspera por la
noche y un widget de panel.

Probada con la API real de ReCollect (Vancouver, Ottawa); desarrollada fuera de
las zonas atendidas: sus comentarios son bienvenidos.

## Lo que obtiene

- Un **dispositivo de recogida** con tres funciones: el próximo día de
  recogida, los días que faltan (0 = hoy) y los residuos recogidos ese día
  («Basura, Contenedor verde»).
- Un **disparador de escena** «Recogida de residuos mañana», lanzado una vez el
  día anterior a cada recogida a la hora elegida: hora de sacar los
  contenedores.
- Una **acción de escena** «Próxima recogida de residuos»: la próxima recogida
  en una frase lista para enviar o decir, con su fecha, residuos y días
  restantes.
- Un **widget de panel** con los próximos días de recogida, hoy y mañana
  resaltados.

## Requisitos

- Gladys Assistant 5.3.0 o posterior.
- Una ciudad que publique su calendario a través de ReCollect. Si el
  calendario de recogida del sitio de su ciudad muestra «ReCollect» abajo, o su
  dirección contiene `recollect`, es el caso.
- Ni cuenta ni clave de API: el calendario es público.

## Instalación

En Gladys, abra **Integraciones → Instalar desde GitHub** e introduzca
`https://github.com/guim31/gladys-recollect`. Cuando se le pida, permita el
acceso a la ubicación de su casa: solo se usa si no indica una dirección.

## Configuración

### Ajustes

- **Área ReCollect**: normalmente el nombre de su ciudad tal como ReCollect lo
  conoce, por ejemplo `Vancouver` u `Ottawa`. Obligatoria, salvo si ambos ID de
  abajo están rellenados: la dirección se busca dentro de ella.
- **Dirección**: el número y el nombre de la calle. Déjela vacía para usar la
  ubicación de su casa en Gladys (Ajustes → Casas).
- **ID de lugar** e **ID de servicio** (opcionales): solo si no se encuentra el
  área o la dirección. Ambos aparecen en la dirección del calendario de su
  ciudad (`…/places/<lugar>/services/<servicio>/…`); la acción **Encontrar mi
  lugar** también los da. Cuando ambos están rellenados, tienen prioridad
  sobre el área y la dirección.
- **Idioma de los textos**: nombres de las funciones, fechas y frases de las
  escenas. ReCollect traduce los nombres de los residuos al francés y al
  español cuando la ciudad lo permite; en alemán, se quedan en inglés.
- **Intervalo de actualización (horas)**: frecuencia de lectura del
  calendario, 6 horas por defecto.
- **Hora del recordatorio (día anterior)**: la hora, el día anterior a una
  recogida, en la que se activa «Recogida de residuos mañana» (19 horas por
  defecto).

### Encontrar su área y su lugar

La acción **Encontrar mi lugar** enumera las direcciones de un área que
coinciden con lo que escribe, con sus ID de lugar y de servicio. Deje sus
campos vacíos para buscar el área y la dirección de la configuración. Copie su
dirección tal como aparece en el campo Dirección, o sus dos ID en los campos
opcionales, y guarde.

### Comprobar

La acción **Probar la configuración** lee el calendario enseguida e indica el
lugar encontrado, sus ID y las cinco próximas recogidas. Cualquier problema
(área desconocida, dirección no encontrada, lugar fuera del área atendida,
ReCollect inaccesible) se muestra en rojo, y también como estado de la
integración.

Después de guardar, abra la pestaña **Descubrir** de la integración y añada el
dispositivo de recogida.

## Dispositivo

| Función                         | Tipo              | Valor                                      |
| ------------------------------- | ----------------- | ------------------------------------------ |
| Próxima recogida                | texto             | «jueves, 17 de diciembre»                  |
| Días hasta la recogida          | duración, en días | 0 el día de la recogida, 1 el día anterior |
| Residuos de la próxima recogida | texto             | «Basura, Contenedor verde»                 |

El dispositivo pertenece a la ciudad (el servicio ReCollect), no a la
dirección: cambiar de dirección dentro de la misma ciudad conserva el
dispositivo, su historial y sus escenas. Sin recogidas en los próximos 60 días,
ambos textos indican «Ninguna recogida prevista» y el número de días deja de
actualizarse.

## Widget de panel

**Recogidas de residuos** enumera los próximos días de recogida, uno por fila:
la fecha, «mañana» o «dentro de 8 días», y los residuos recogidos. Hoy y mañana
aparecen en naranja. Sus ajustes: el número de recogidas mostradas (3, 5 o 10),
y si se muestran el nombre del dispositivo y la cuenta atrás.

## Disparador de escena

**Recogida de residuos mañana** se activa una vez por recogida, el día
anterior, a la hora del recordatorio. Si Gladys o la integración arranca más
tarde esa noche, se activa al arrancar; nunca se activa dos veces para la misma
recogida, ni siquiera tras un reinicio. Transmite a las acciones de la escena:

- **Residuos recogidos**: «Basura, Contenedor verde»;
- **Fecha (AAAA-MM-DD)**: el día de la recogida;
- **Frase de recordatorio**: «Mañana hay recogida de residuos: Basura,
  Contenedor verde.», en el idioma de la configuración.

## Acción de escena

**Próxima recogida de residuos** da:

- **Frase**: «Próxima recogida de residuos mañana (jueves, 17 de diciembre):
  Contenedor verde.»;
- **Fecha (AAAA-MM-DD)**, **Residuos recogidos**;
- **Días restantes**: un número, -1 sin recogidas en los próximos 60 días.

Añada después un «Continuar solo si» sobre los días restantes para actuar solo
algunos días.

## Ejemplos de escenas

- Cada víspera por la noche: disparador «Recogida de residuos mañana», luego un
  mensaje con la frase de recordatorio a la familia.
- Cada mañana a las 7: acción «Próxima recogida de residuos», «Continuar solo
  si» los días restantes valen 0, luego decir la frase en un altavoz.
- Solo la semana del contenedor verde: disparador «Recogida de residuos
  mañana», luego un mensaje con los residuos recogidos, para ver de un vistazo
  qué contenedores sacar.

## Datos y actualización

- El calendario se lee en la API pública de ReCollect cada pocas horas (una
  solicitud), con 60 días de antelación, y una hora más tarde tras un fallo. El
  lugar se busca una vez (dos solicitudes más como máximo) y de nuevo cuando
  cambia la configuración. Mantenga un intervalo razonable: la API es gratuita
  y la comparten todas las ciudades que la usan.
- Los días restantes y el recordatorio se calculan cada minuto a partir del
  calendario guardado, sin solicitud, en la zona horaria de Gladys.
- Solo se guardan las recogidas: los días de entrega, los eventos en puntos
  limpios y los festivos no lo son. Una recogida desplazada por un festivo
  aparece en su nuevo día, tal como la publica su ciudad.
- La integración solo guarda la fecha del último recordatorio, en su volumen
  `/data`. Su dirección, o sin ella las coordenadas de su casa (redondeadas a unos
  10 m), solo se envía a ReCollect para encontrar su lugar.

## Solución de problemas

- **«ReCollect no conoce ningún área …»**: compruebe la ortografía en la página
  del calendario de su ciudad, o use los ID de lugar y de servicio.
- **«Ninguna dirección coincide con …»**: indique solo el número y el nombre de
  la calle, sin la ciudad, la provincia ni el código postal.
- **«ReCollect no tiene calendario de recogida para este lugar y servicio»**:
  la dirección o la casa está fuera del área atendida; compruebe la ubicación
  de su casa en Gladys.
- **El dispositivo no está en la pestaña Descubrir**: ejecute **Probar la
  configuración** y lea el mensaje.
- Registros: en Gladys, Integraciones → ReCollect Waste → Registros. Defina
  `LOG_LEVEL=debug` para una línea por lectura.

## Limitaciones

- Un solo lugar por integración.
- El calendario es el que la ciudad publica en ReCollect: un cambio no
  anunciado llega a Gladys en la siguiente lectura.
- Los nombres de los residuos son los de la ciudad; ReCollect no tiene nombres
  en alemán.
- Sin relación con ReCollect Systems ni con las ciudades que lo usan.

## Créditos

- [ReCollect](https://recollect.net), cuya API pública lee esta integración.
- La integración de Home Assistant `recollect_waste` y la biblioteca
  [aiorecollect](https://github.com/bachya/aiorecollect) de Aaron Bach (MIT),
  que mostraron cómo leer los eventos.
- Construida con el
  [SDK de integración de Gladys](https://github.com/GladysAssistant/integration-sdk-js).
