import contacts from '../../../art/november/crossing/contacts.json' with {type:'json'}
import board from '../../../art/windmill/cues.json' with {type:'json'}

// Use the very same contact, release, travel and landing as the public game.
const roll=board.november[0]
export const hit={...contacts,roll:roll.at,land:roll.at+roll.duration}
