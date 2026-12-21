// The four current research lines, in reading order. Their scenes are being designed: until one is
// published, the home page lists its question as plain text under Research, and #chapter/<slug> lands there.
export const chapters=[
 {slug:'silent-memory',question:'Why does a remembered example stop teaching?',published:false},
 {slug:'signed-drift',question:'When does new data move an old class the wrong way?',published:false},
 {slug:'sparse-cache',question:'How much of a distribution does one number remember?',published:false},
 {slug:'majority',question:'Is a majority better than its voters?',published:false}
];
export const chapter=slug=>chapters.find(c=>c.slug===slug);
export const embargo='Under review. Details on publication.';
