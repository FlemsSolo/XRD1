import { SelectedObj } from './PlaceObject.js' ;

export const PolyNames = [
"Tetrahedron", // 5 Platonic
"Hexahedron",
"Octahedron",
"Dodecahedron",
"Icosahedron",
"Truncated Tetrahedron", // 13 Archimedean
"Truncated Cube",
"Truncated Octahedron",
"Truncated Dodecahedron",
"Truncated Icosahedron",
"Cuboctahedron",
"RhombiCuboctahedron",
"Truncated Cuboctahedron",
"Snub Cube",
"IcosiDodecahedron",
"RhombicosiDodecahedron",
"Truncated IcosiDodecahedron",
"Snub Dodecahedron",
"Blue ButterFly" // Not A Simple Mesh
] ;

// -------------------------------------------------------------------------

export const Panel = document.getElementById('Panel');
export const SelPanel = document.getElementById('SelPanel');
export const PlaceBut = document.getElementById('PlaceBtn');
export const PolySel = document.getElementById('PolySel');

function 
MakeSelect(SelObj) 
  {
	let HtmlStr = '' ;
	//HtmlStr += '<select name="PolySel" id="PolySel">' ;
  HtmlStr += '  <optgroup label="Platonic Polys">' ;
	for (let t = 0 ; t < 5 ; t++)
  	HtmlStr += '    <option value="'+PolyNames[t]+'">'+PolyNames[t]+'</option>' ;
  HtmlStr += '  </optgroup>' ;
  HtmlStr += '  <optgroup label="Archimedean Polys">' ;
	for (let t = 5 ; t < PolyNames.length ; t++) // The Rest Is Archimedian
  	HtmlStr += '    <option value="'+PolyNames[t]+'">'+PolyNames[t]+'</option>' ;
  HtmlStr += '  </optgroup>' ;
  //HtmlStr += '</select>' ;
	document.getElementById(SelObj).innerHTML = HtmlStr ;
	}

// -------------------------------------------------------------------------

function
ToggleSelect(evt, PanelID) 
	{
  var current = document.getElementById(PanelID).getElementsByClassName("Sel");
  current[0].classList.remove("Sel");
	evt.target.classList.add("Sel"); console.log("But",evt.target.name);

	if (evt.target.name === "ChoosePlaceBtn")
		{
		SelPanel.style.display = "flex" ;
		document.getElementById('TransPanel').style.display = "none" ;
		}
		
	else if (evt.target.name === "ChooseTransBtn")
		{
		if (SelectedObj === null) return ;
		document.getElementById('TransPanel').style.display = "flex" ;
		document.getElementById('SelPanel').style.display = "none" ;
		}
		
	else if (evt.target.name === "TransMoveBtn")
		{
		document.getElementById('MovSliders').style.display = "flex" ;
		document.getElementById('ScaleSliders').style.display = "none" ;
		document.getElementById('RotSliders').style.display = "none" ;
		}
		
	else if (evt.target.name === "TransScaleBtn")
		{
		document.getElementById('MovSliders').style.display = "none" ;
		document.getElementById('ScaleSliders').style.display = "flex" ;
		document.getElementById('RotSliders').style.display = "none" ;
		}
		
	else if (evt.target.name === "TransRotBtn")
		{
		document.getElementById('MovSliders').style.display = "none" ;
		document.getElementById('ScaleSliders').style.display = "none" ;
		document.getElementById('RotSliders').style.display = "flex" ;
		}
  }

const ChoosePlaceBtn = document.getElementById('ChoosePlaceBtn');
ChoosePlaceBtn.addEventListener("click", (evt) => ToggleSelect(evt, "PanelButs"));

const ChooseTransBtn = document.getElementById('ChooseTransBtn');
ChooseTransBtn.addEventListener("click", (evt) => ToggleSelect(evt, "PanelButs"));

const TransMoveBtn = document.getElementById('TransMoveBtn');
TransMoveBtn.addEventListener("click", (evt) => ToggleSelect(evt, "TransPanel"));

const TransScaleBtn = document.getElementById('TransScaleBtn');
TransScaleBtn.addEventListener("click", (evt) => ToggleSelect(evt, "TransPanel"));

const TransRotBtn = document.getElementById('TransRotBtn');
TransRotBtn.addEventListener("click", (evt) => ToggleSelect(evt, "TransPanel"));

// -------------------------------------------------------------------------

var sliderMovX = document.getElementById("MovXSlide");
var sliderMovY = document.getElementById("MovYSlide");
var sliderMovZ = document.getElementById("MovZSlide");
var sliderScaleX = document.getElementById("ScaleXSlide");
var sliderScaleY = document.getElementById("ScaleYSlide");
var sliderScaleZ = document.getElementById("ScaleZSlide");
var sliderRotX = document.getElementById("RotXSlide");
var sliderRotY = document.getElementById("RotYSlide");
var sliderRotZ = document.getElementById("RotZSlide");

var output = document.getElementById("SliderOut");
output.innerHTML = sliderMovX.value; // Display the default slider value

function 
Slider_Changed(evt, theOutput) 
	{
	const LastVal = evt.target.value ;
	evt.target.value = 0 ;
  theOutput.innerHTML = LastVal ; //this.value;
	} 


// Update the current slider value (each time you drag the slider handle)
/*sliderMovX.oninput = function() 
	{
  output.innerHTML = this.value;
	} */
sliderMovX.addEventListener("input", (evt) => output.innerHTML = evt.target.value);
sliderMovX.addEventListener("change", (evt) => Slider_Changed(evt, output));
sliderMovY.addEventListener("input", (evt) => output.innerHTML = evt.target.value);
sliderMovY.addEventListener("change", (evt) => Slider_Changed(evt, output));
sliderMovZ.addEventListener("input", (evt) => output.innerHTML = evt.target.value);
sliderMovZ.addEventListener("change", (evt) => Slider_Changed(evt, output));

sliderScaleX.addEventListener("input", (evt) => output.innerHTML = evt.target.value);
sliderScaleX.addEventListener("change", (evt) => Slider_Changed(evt, output));
sliderScaleY.addEventListener("input", (evt) => output.innerHTML = evt.target.value);
sliderScaleY.addEventListener("change", (evt) => Slider_Changed(evt, output));
sliderScaleZ.addEventListener("input", (evt) => output.innerHTML = evt.target.value);
sliderScaleZ.addEventListener("change", (evt) => Slider_Changed(evt, output));

sliderRotX.addEventListener("input", (evt) => output.innerHTML = evt.target.value);
sliderRotX.addEventListener("change", (evt) => Slider_Changed(evt, output));
sliderRotY.addEventListener("input", (evt) => output.innerHTML = evt.target.value);
sliderRotY.addEventListener("change", (evt) => Slider_Changed(evt, output));
sliderRotZ.addEventListener("input", (evt) => output.innerHTML = evt.target.value);
sliderRotZ.addEventListener("change", (evt) => Slider_Changed(evt, output));

// -------------------------------------------------------------------------

export default MakeSelect ;

// -------------------------------------------------------------------------
