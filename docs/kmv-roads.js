import {kmvNetwork} from './kmv-network.js?v=21343'
import {stationRoads} from './rail-data.js?v=21343'
import {airportBranches} from './airport-data.js?v=1'

// Use the same carriageways for distant traffic and driving. Long links
// provide a light traffic layer without allocating cars on every ramp.
export const regionalRoads=[
 ...kmvNetwork.filter(([,,,,existing])=>!existing).map(([,width,,,,points])=>[width,points]),
 ...stationRoads.map(([,width,points])=>[width,points]),
 ...airportBranches.map(([,width,,points])=>[width,points])
].filter(([width,points])=>width>=6&&points.length>=65).map(([,points])=>points)
