export const languages = {
  en: 'English',
  pl: 'Polski',
  cs: 'Čeština',
  de: 'Deutsch',
  it: 'Italiano',
  es: 'Español',
}
const keys = Object.keys(languages)
const copy = `
title|Where should you go?|Gdzie na wakacje?|Kam na dovolenou?|Wohin in den Urlaub?|Dove andare in vacanza?|¿Dónde ir de vacaciones?
intro|Pick your dates and ideal weather. Compare {count} destinations using 20 years of weather data.|Wybierz termin i pogodę. Porównaj {count} kierunki na podstawie danych z 20 lat.|Vyberte termín a ideální počasí. Porovnejte {count} destinací podle údajů za 20 let.|Wähle Reisezeit und Wunschwetter. Vergleiche {count} Reiseziele mit Wetterdaten aus 20 Jahren.|Scegli le date e il clima ideale. Confronta {count} mete con i dati meteo di 20 anni.|Elige las fechas y tu tiempo ideal. Compara {count} destinos con 20 años de datos meteorológicos.
analyticsSettings|Analytics settings|Ustawienia analityki|Nastavení analytiky|Analyse-Einstellungen|Impostazioni di analisi|Ajustes de analítica
analyticsInfo|Allow Google Analytics cookies to measure visits to Holiday Planner?|Czy zgadzasz się na pliki cookie Google Analytics do pomiaru odwiedzin w Holiday Planner?|Povolíte soubory cookie Google Analytics k měření návštěvnosti služby Holiday Planner?|Dürfen wir mit Cookies von Google Analytics die Besuche bei Holiday Planner messen?|Consenti i cookie di Google Analytics per misurare le visite a Holiday Planner?|¿Permites el uso de cookies de Google Analytics para medir las visitas a Holiday Planner?
privacy|How Google uses data|Jak Google używa danych|Jak Google používá data|Datennutzung durch Google|Come Google usa i dati|Cómo utiliza Google los datos
allow|Allow|Zgadzam się|Povolit|Zulassen|Accetta|Aceptar
decline|Decline|Odmawiam|Odmítnout|Ablehnen|Rifiuta|Rechazar
about|How it works|Jak to działa|Jak to funguje|So funktioniert’s|Come funziona|Cómo funciona
language|Language|Język|Jazyk|Sprache|Lingua|Idioma
share|Share|Udostępnij|Sdílet|Teilen|Condividi|Compartir
copy|Copy link|Kopiuj link|Kopírovat odkaz|Link kopieren|Copia link|Copiar enlace
copied|Link copied|Skopiowano link|Odkaz zkopírován|Link kopiert|Link copiato|Enlace copiado
shareInfo|This link includes your dates and weather settings.|Link zawiera termin i wybrane warunki pogodowe.|Odkaz obsahuje termín i vybrané počasí.|Im Link sind Reisezeit und Wetterwünsche enthalten.|Il link include le date e le preferenze meteo.|El enlace incluye las fechas y tus preferencias de tiempo.
dates|Travel dates|Termin wyjazdu|Termín cesty|Reisezeitraum|Date del viaggio|Fechas del viaje
temp|Daily high|Temperatura maks.|Denní maximum|Tageshöchstwert|Massima diurna|Máxima diaria
rain|Daily rainfall|Opady na dzień|Denní srážky|Niederschlag pro Tag|Pioggia al giorno|Lluvia diaria
good|Days that match|Dni z dobrą pogodą|Vyhovující dny|Passende Tage|Giorni ideali|Días ideales
atLeast|At least {n} of {total}|Min. {n} z {total}|Min. {n} z {total}|Mind. {n} von {total}|Min. {n} su {total}|Mín. {n} de {total}
every|Any amount|Bez limitu|Bez omezení|Unbegrenzt|Nessun limite|Sin límite
tempInfo|Range for the highest temperature of the day in °C, including both limits.|Zakres najwyższej temperatury dnia w °C. Obie wartości graniczne są wliczane.|Rozmezí nejvyšší denní teploty ve °C včetně obou mezí.|Bereich für die Tageshöchsttemperatur in °C einschließlich beider Grenzen.|Intervallo della temperatura massima giornaliera in °C, estremi inclusi.|Intervalo de temperatura máxima diaria en °C, incluidos ambos extremos.
rainInfo|Total precipitation for the day must be below this amount.|Suma opadów w ciągu dnia musi być mniejsza od wybranej wartości.|Denní úhrn srážek musí být nižší než vybraná hodnota.|Die tägliche Niederschlagsmenge muss unter diesem Wert liegen.|Le precipitazioni giornaliere devono essere inferiori a questa soglia.|La precipitación diaria debe ser inferior al valor elegido.
goodInfo|Minimum number of days that must meet both weather conditions during the trip.|Minimalna liczba dni wyjazdu, w których temperatura i opady muszą jednocześnie spełniać Twoje wymagania.|Nejmenší počet dní, kdy teplota i srážky musí splnit vaše podmínky.|An wie vielen Tagen müssen Temperatur und Niederschlag gleichzeitig passen?|Numero minimo di giorni in cui temperatura e precipitazioni devono soddisfare entrambi i criteri.|Número mínimo de días en que deben cumplirse las dos condiciones.
earlier|One week earlier|Tydzień wcześniej|O týden dříve|Eine Woche früher|Una settimana prima|Una semana antes
later|One week later|Tydzień później|O týden později|Eine Woche später|Una settimana dopo|Una semana después
slide|Move the trip|Przesuń termin|Posunout termín|Reise verschieben|Sposta il viaggio|Mover el viaje
start|Choose a start date|Wybierz początek wyjazdu|Vyberte začátek cesty|Anreisetag wählen|Scegli la partenza|Elige el inicio
finish|Choose the last day (up to 31 days)|Wybierz ostatni dzień (do 31 dni)|Vyberte poslední den (až 31 dní)|Letzten Tag wählen (bis 31 Tage)|Scegli l’ultimo giorno (fino a 31 giorni)|Elige el último día (hasta 31 días)
duration|Days|Liczba dni|Počet dní|Tage|Giorni|Días
prevMonth|Previous month|Poprzedni miesiąc|Předchozí měsíc|Vorheriger Monat|Mese precedente|Mes anterior
nextMonth|Next month|Następny miesiąc|Další měsíc|Nächster Monat|Mese successivo|Mes siguiente
apply|Apply|Zastosuj|Použít|Übernehmen|Applica|Aplicar
close|Close|Zamknij|Zavřít|Schließen|Chiudi|Cerrar
reset|Reset|Przywróć ustawienia|Obnovit|Zurücksetzen|Ripristina|Restablecer
all|Worldwide|Cały świat|Celý svět|Weltweit|Tutto il mondo|Todo el mundo
EU|Europe|Europa|Evropa|Europa|Europa|Europa
AS|Asia|Azja|Asie|Asien|Asia|Asia
AF|Africa|Afryka|Afrika|Afrika|Africa|África
OC|Oceania|Oceania|Oceánie|Ozeanien|Oceania|Oceanía
SA|South America|Ameryka Południowa|Jižní Amerika|Südamerika|America del Sud|Sudamérica
NA|North America|Ameryka Północna|Severní Amerika|Nordamerika|America del Nord|Norteamérica
region|Region|Region|Oblast|Region|Regione|Región
map|Map|Mapa|Mapa|Karte|Mappa|Mapa
list|List|Lista|Seznam|Liste|Elenco|Lista
fit|Match|Dopasowanie|Shoda|Trefferquote|Affinità|Coincidencia
top|Top destinations|Najlepsze kierunki|Nejlepší destinace|Beste Reiseziele|Mete migliori|Mejores destinos
search|Search destinations|Szukaj kierunku|Hledat destinaci|Reiseziel suchen|Cerca una meta|Buscar destino
placeholder|City or country worldwide|Miasto lub kraj na świecie|Město nebo země kdekoliv|Stadt oder Land weltweit|Città o paese nel mondo|Ciudad o país del mundo
results|Search results|Wyniki wyszukiwania|Výsledky hledání|Suchergebnisse|Risultati|Resultados
saved|Favourites|Ulubione|Oblíbené|Favoriten|Preferiti|Favoritos
save|Add to favourites|Dodaj do ulubionych|Přidat k oblíbeným|Zu Favoriten hinzufügen|Aggiungi ai preferiti|Añadir a favoritos
unsave|Remove from favourites|Usuń z ulubionych|Odebrat z oblíbených|Aus Favoriten entfernen|Rimuovi dai preferiti|Quitar de favoritos
empty|No places found. Try another city or country.|Brak wyników. Spróbuj innego miasta lub kraju.|Žádná místa. Zkuste jiné město nebo zemi.|Keine Treffer. Versuche eine andere Stadt oder ein anderes Land.|Nessun risultato. Prova un’altra città o un altro paese.|Sin resultados. Prueba otra ciudad u otro país.
noSaved|Tap the heart next to a place to save it on this device.|Kliknij serce obok miejsca, aby zapisać je na tym urządzeniu.|Klepnutím na srdíčko si místo uložíte na tomto zařízení.|Tippe auf das Herz neben einem Ort, um ihn auf diesem Gerät zu speichern.|Tocca il cuore accanto a una meta per salvarla su questo dispositivo.|Pulsa el corazón de un destino para guardarlo en este dispositivo.
years|{n} of 20 years|{n} z 20 lat|{n} z 20 let|{n} von 20 Jahren|{n} anni su 20|{n} de 20 años
load|Checking 20 years of weather data…|Sprawdzamy dane pogodowe z 20 lat…|Zpracováváme počasí za 20 let…|20 Jahre Wetterdaten werden geladen…|Analisi di 20 anni di dati meteo…|Analizando 20 años de datos…
fail|Couldn’t load the weather data.|Nie udało się pobrać danych o pogodzie.|Nepodařilo se načíst data o počasí.|Wetterdaten konnten nicht geladen werden.|Impossibile caricare i dati meteo.|No se han podido cargar los datos.
retry|Try again|Spróbuj ponownie|Zkusit znovu|Erneut versuchen|Riprova|Volver a intentar
data|Data|Dane|Data|Daten|Dati|Datos
disclaimer|Historical data, not a forecast|Dane historyczne. To nie jest prognoza|Historická data, nikoli předpověď|Historische Daten, keine Vorhersage|Dati storici, non previsioni|Datos históricos, no un pronóstico
credits|Photo credits|Autorzy zdjęć|Autoři fotografií|Bildnachweise|Crediti fotografici|Créditos de las fotos
photos|Wikimedia Commons photos converted to WebP and cropped for display. See individual licences.|Zdjęcia z Wikimedia Commons przekonwertowano do WebP i wykadrowano. Każde ma własną licencję.|Fotografie z Wikimedia Commons byly převedeny do WebP a oříznuty. U každé najdete licenci.|Bilder aus Wikimedia Commons, in WebP konvertiert und zugeschnitten. Siehe jeweilige Lizenz.|Foto da Wikimedia Commons convertite in WebP e ritagliate. Vedi le singole licenze.|Fotos de Wikimedia Commons convertidas a WebP y recortadas. Consulta cada licencia.
average|Daily averages|Średnie dzienne|Denní průměry|Tagesmittelwerte|Medie giornaliere|Medias diarias
avgTemp|Average high|Śr. maksimum|Prům. maximum|Ø Höchstwert|Media massime|Máxima media
avgRain|Avg. daily rain|Śr. opady na dzień|Prům. denní srážky|Ø Regen pro Tag|Pioggia media al giorno|Lluvia media diaria
best|Best dates|Najlepsze terminy|Nejlepší termíny|Beste Reisezeiten|Date migliori|Mejores fechas
bestInfo|Each cell shows how many of the 20 years met both weather conditions on that day.|Każde pole pokazuje, w ilu z 20 lat temperatura i opady w tym dniu spełniały Twoje warunki.|Každé políčko ukazuje, v kolika z 20 let teplota i srážky v daný den splnily vaše podmínky.|Jedes Feld zeigt, in wie vielen der 20 Jahre Temperatur und Niederschlag an diesem Tag gepasst haben.|Ogni casella indica in quanti dei 20 anni la temperatura e le precipitazioni di quel giorno hanno soddisfatto i tuoi criteri.|Cada casilla indica en cuántos de los 20 años la temperatura y las precipitaciones de ese día cumplieron tus requisitos.
monthInfo|The bold number below each date shows how many of the 20 years met both weather conditions.|Pogrubiona liczba pod datą pokazuje, w ilu z 20 lat pogoda spełniała oba warunki.|Tučné číslo pod datem udává, v kolika z 20 let počasí splnilo obě podmínky.|Die fettgedruckte Zahl unter dem Datum zeigt, in wie vielen der 20 Jahre beide Bedingungen erfüllt waren.|Il numero in grassetto sotto la data indica in quanti dei 20 anni il meteo ha soddisfatto entrambi i criteri.|El número en negrita bajo cada fecha indica en cuántos de los 20 años se cumplieron ambas condiciones.
zoomMonth|Select a month to see it in detail.|Wybierz miesiąc, aby go powiększyć.|Výběrem měsíce zobrazíte podrobnosti.|Wähle einen Monat für die Detailansicht.|Seleziona un mese per ingrandirlo.|Selecciona un mes para ampliarlo.
wholeYear|Full year|Cały rok|Celý rok|Ganzes Jahr|Tutto l’anno|Todo el año
prevDay|Previous day|Poprzedni dzień|Předchozí den|Vorheriger Tag|Giorno precedente|Día anterior
nextDay|Next day|Następny dzień|Další den|Nächster Tag|Giorno successivo|Día siguiente
bestTrip|Best trip|Najlepszy termin|Nejlepší termín|Beste Reisezeit|Periodo migliore|Mejor fecha
tripScore|Full trip|Cały wyjazd|Celý pobyt|Ganze Reise|Intero viaggio|Viaje completo
leapNote|For 29 February we use 28 February in non-leap years.|Dla 29 lutego w latach nieprzestępnych uwzględniamy 28 lutego.|V nepřestupných letech používáme místo 29. února 28. únor.|In Nichtschaltjahren zählt für den 29. Februar der 28. Februar.|Negli anni non bisestili usiamo il 28 febbraio al posto del 29.|En años no bisiestos usamos el 28 de febrero en lugar del 29.
createdBy|Created by|Autor strony|Autor webu|Erstellt von|Creato da|Creado por
use|Use these dates|Wybierz ten termin|Použít termín|Zeitraum wählen|Usa queste date|Usar estas fechas
history|Year by year|Rok po roku|Rok po roce|Jahr für Jahr|Anno per anno|Año a año
inspect|Tap any day to see its temperature and rainfall.|Wybierz dzień, aby zobaczyć temperaturę i opady.|Klepnutím na den zjistíte teplotu a srážky.|Tippe auf einen Tag für Temperatur und Niederschlag.|Tocca un giorno per vedere temperatura e pioggia.|Pulsa un día para consultar la temperatura y la lluvia.
yes|Matches|Spełnia warunki|Vyhovuje|Passend|Ideale|Cumple
no|Outside range|Poza zakresem|Nevyhovuje|Unpassend|Fuori intervallo|Fuera de rango
explain|Holiday Planner checks the weather for your dates in each year from 2006 to 2025. A day counts if its high is within your range and precipitation stays below your limit. If enough days qualify, that year counts as a match.|Holiday Planner sprawdza pogodę w wybranym terminie w każdym roku od 2006 do 2025. Dzień zaliczamy, jeśli najwyższa temperatura mieści się w wybranym zakresie, a suma opadów jest poniżej limitu. Rok zaliczamy, gdy takich dni jest co najmniej tyle, ile wybierzesz.|Holiday Planner porovná počasí ve zvoleném termínu v každém roce od roku 2006 do roku 2025. Den vyhovuje, pokud je nejvyšší teplota ve zvoleném rozmezí a srážky jsou pod limitem. Rok se započítá, pokud vyhovuje alespoň zvolený počet dní.|Holiday Planner prüft das Wetter für deine Reisedaten in jedem Jahr von 2006 bis 2025. Ein Tag zählt, wenn die Höchsttemperatur im gewählten Bereich und der Niederschlag unter deiner Grenze liegt. Stimmen genügend Tage, zählt das Jahr als Treffer.|Holiday Planner verifica il meteo nelle date scelte per ogni anno dal 2006 al 2025. Un giorno è ideale se la massima rientra nell’intervallo e le precipitazioni sono sotto la soglia. Se i giorni ideali raggiungono il minimo scelto, l’anno viene conteggiato.|Holiday Planner comprueba el tiempo en las fechas elegidas para cada año de 2006 a 2025. Un día cuenta si la máxima está dentro del intervalo y la precipitación no supera ni iguala el límite. El año cuenta si se alcanza el mínimo de días.
example|85% means 17 of the 20 trips met your criteria. Ties are ranked by the total number of matching days.|85% oznacza, że 17 z 20 wyjazdów spełniłoby Twoje wymagania. Przy remisie decyduje łączna liczba pasujących dni.|85 % znamená, že 17 z 20 cest by splnilo vaše podmínky. Při shodě rozhoduje celkový počet vyhovujících dní.|85 % bedeutet, dass 17 von 20 Reisen gepasst hätten. Bei Gleichstand zählt die Gesamtzahl passender Tage.|L’85% indica che 17 viaggi su 20 avrebbero soddisfatto i criteri. A parità di risultato conta il totale dei giorni ideali.|El 85 % indica que 17 de los 20 viajes habrían cumplido tus criterios. En caso de empate cuenta el total de días ideales.
method|NASA POWER provides estimates for the area around each place. Conditions can vary, especially on coasts and in the mountains. We use the same starting day and trip length each year. In non-leap years, 29 February becomes 28 February.|NASA POWER podaje szacunki dla okolicy. Na wybrzeżu i w górach lokalna pogoda może się różnić. Co roku przyjmujemy tę samą datę rozpoczęcia i długość wyjazdu. W zwykłym roku zamiast 29 lutego wybieramy 28 lutego.|NASA POWER poskytuje odhady pro okolí místa. Počasí se může lišit zejména na pobřeží a v horách. Každý rok dodržujeme stejné datum začátku a délku cesty. V nepřestupném roce nahradíme 29. únor 28. únorem.|NASA POWER liefert Schätzwerte für die Umgebung. Besonders an Küsten und im Gebirge kann das Wetter abweichen. Reisedauer und Startdatum bleiben gleich. In normalen Jahren wird der 29. Februar zum 28. Februar.|NASA POWER fornisce stime per la zona. Il tempo può variare soprattutto sulle coste e in montagna. La durata e la data di partenza restano uguali. Negli anni non bisestili il 29 febbraio diventa il 28 febbraio.|NASA POWER ofrece estimaciones para la zona. El tiempo puede variar sobre todo en la costa y la montaña. Conservamos la duración y la fecha de inicio. En años no bisiestos el 29 de febrero pasa al 28.
`
  .trim()
  .split('\n')
const messages = Object.fromEntries(
  copy.map((row) => {
    const [key, ...values] = row.split('|')
    if (values.length !== keys.length) throw Error(key)
    return [key, values]
  })
)
export function translator(lang) {
  const index = keys.indexOf(lang)
  return (key, vars = {}) => messages[key][index].replace(/\{(\w+)\}/g, (_, field) => vars[field])
}
