// The local mountain survey stays below the globe transition even at the
// highest summit. Keep the eye inside the measured tile at every azimuth.
export function peakRadius(x,z,west,east,north,south){
 return Math.min(10000,x-west,east-x,z-north,south-z)
}

export function peakLimit(record,x,z){
 if(!record||Math.hypot(record.x-x,record.z-z)>1)return 0
 // Links round the focus to whole metres. A deliberate pan leaves the orbit.
 if(record.peakRadius)return record.peakRadius
 if(['bermamyt-2132','bermamyt-2136','gum-6524'].includes(record.code))return 2000
 if(record.n.startsWith('Гора ')||record.n.endsWith(' Седло'))return 1500
 return 0
}
