import source from '../../data/silson24-verified.json';
import {verifiedParticipation,type SilsonSnapshot} from './aftercare';
export const SILSON24_SNAPSHOT:SilsonSnapshot=source as SilsonSnapshot;
export function lookupSilson24(identity:{name:string;address:string}){
 return verifiedParticipation(SILSON24_SNAPSHOT,identity);
}
