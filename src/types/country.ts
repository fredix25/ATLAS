export interface GeoProps { ISO_A3?: string; ADM0_A3?: string; ISO_A3_EH?: string; NAME?: string; CONTINENT?: string; __cca3?: string }
export interface GeoFeature { type: 'Feature'; properties: GeoProps; geometry: { type: string; coordinates: any } }
export interface Country {
  cca2: string; cca3: string; name: string; official: string; capital: string[]; continent: string
  region: string; subregion: string; population: number | null; area: number; flag: string
  languages: string[]; currencies: { code: string; name: string; symbol: string }[]
  timezones: string[]; borders: string[]; lat: number; lng: number; landlocked: boolean
  tld: string[]; drivingSide?: string; feature?: GeoFeature
}
export interface City { name: string; region: string; population: number }
