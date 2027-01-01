'use strict';
// Clue pictures for Guess the Bhagwan, served from public/clues as 320px WebP.
// FLUENT pictures are, or include, Microsoft Fluent Emoji (MIT). The licence is served at /clues/LICENSE.txt.
// DRAWN pictures were drawn for this site.
const FLUENT=['beads','book','chariot','cow','crescent','devotion','dove','earth','elephant','elephants','fire','havan','horses','kailash','lion','lotus','moon','mountain','mouse','peacock','goat','squirrel','star','sun','sunrise','swan','vanara','vrindavan'];
const DRAWN=['berries','bow','butter','chakra','coins','commander','conch','crown','flute','forest','four-faces','gada','grove','kalash','laddoos','modak','night-sky','patang','peacock-feather','pillar','ramayana','serpent','shesha','trident','trident-red','vedas','veena','vel','water-pot'];
const PICTURES=new Set([...FLUENT,...DRAWN]);
module.exports={PICTURES,FILES:new Set([...PICTURES].map(name=>name+'.webp').concat('LICENSE.txt'))};
