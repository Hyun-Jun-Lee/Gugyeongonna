export const characters = [
  ...Array.from({ length: 7 }, (_, i) => ({ id: `character-male-${String.fromCharCode(97 + i)}`, name: `남성 ${i + 1}` })),
  ...Array.from({ length: 6 }, (_, i) => ({ id: `character-female-${String.fromCharCode(97 + i)}`, name: `여성 ${i + 1}` })),
  ...[
    ["alien", "외계인"], ["knight", "기사"], ["raider", "레이더"],
    ["robot", "로봇"], ["soldier", "군인"], ["worker", "작업자"], ["zombie", "좀비"],
  ].map(([id, name]) => ({ id: `character-${id}`, name })),
];
export const defaultCharacter = characters[0].id;
export const characterStorageKey = "gugyeongonna:character:v1";
export function validCharacter(id: string | null): string {
  return characters.some(character => character.id === id) ? id! : defaultCharacter;
}
