// Offline copy of 02/atoms.json and the single bonds in 02/bonds.csv.
const specimen = {
  "unit": "one ideal C–X bond",
  "divisorSquared": 3,
  "reflect": "x",
  "atoms": [
    {"id":"c",  "element":"C",  "vector":[ 0, 0, 0]},
    {"id":"br", "element":"Br", "vector":[ 1, 1, 1]},
    {"id":"cl", "element":"Cl", "vector":[ 1,-1,-1]},
    {"id":"f",  "element":"F",  "vector":[-1, 1,-1]},
    {"id":"h",  "element":"H",  "vector":[-1,-1, 1]}
  ],
  "control": {"replace":"f","with":"H"},
  "markers": {
    "C":  {"radius":0.273, "color":"#374459", "symbol":"•"},
    "Br": {"radius":0.324, "color":"#be4429", "symbol":"◆"},
    "Cl": {"radius":0.294, "color":"#158364", "symbol":"▲"},
    "F":  {"radius":0.244, "color":"#3072c4", "symbol":"■"},
    "H":  {"radius":0.203, "color":"#f6f7f6", "symbol":"○"}
  }
};
const bonds = [["c", "br"], ["c", "cl"], ["c", "f"], ["c", "h"]];
