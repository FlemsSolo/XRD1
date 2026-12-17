import * as THREE from 'three';
import { controller1, controller2, WholeSceneGrp, SelectedObj, AssignSelectedObject } from './PlaceObject.js' ;

let raycaster = new THREE.Raycaster() ;
const intersected = [];

export function 
onSelectStart( event ) 
	{
	const controller = event.target;

	DeSelContr(controller1) ; // We Don't Know The Previous Controller
	DeSelContr(controller2) ; // So Deselect Both

  SelContr(event, controller) ;
	}

export function
DeSelContr(LeCtrl)
  {
	if ( LeCtrl.userData.selected !== undefined ) 
		{
		const object = LeCtrl.userData.selected;
		object.children[0].visible = false ; // Hide Box Helper
		LeCtrl.userData.selected = undefined;
		//SelectedObj = null ;
    AssignSelectedObject(null) ;

    document.getElementById('ChoosePlaceBtn').classList.add("Sel") ;
    document.getElementById('ChooseTransBtn').classList.remove("Sel") ;
		document.getElementById('TransPanel').style.display = "none" ;
		document.getElementById('SelPanel').style.display = "flex" ;
		}
	}

function
SelContr(evt, LeCtrl)
  {
  const intersections = getIntersections( LeCtrl );

	if ( intersections.length > 0 ) 
		{
		const intersection = intersections[ 0 ];

		let object = intersection.object;
		object.children[0].visible = true ; // Display Box Helper
		LeCtrl.attach( object );

		LeCtrl.userData.selected = object;
		//SelectedObj = object ;
    AssignSelectedObject(object) ;

		document.getElementById('ChoosePlaceBtn').classList.remove("Sel") ;
    document.getElementById('ChooseTransBtn').classList.add("Sel") ;
    document.getElementById('TransPanel').style.display = "flex" ;
		document.getElementById('SelPanel').style.display = "none" ;
		}

	LeCtrl.userData.targetRayMode = evt.data.targetRayMode;
	}

export function 
onSelectEnd( event ) 
	{
	const controller = event.target;

	if ( controller.userData.selected !== undefined ) 
		{
		const object = controller.userData.selected;
		WholeSceneGrp.attach( object );
		}
	}

// ----------------------------------------------------------------------

function 
getIntersections( controller ) 
	{
	controller.updateMatrixWorld();

	raycaster.setFromXRController( controller );

	return raycaster.intersectObjects( WholeSceneGrp.children, false );
	}

export function 
intersectObjects( controller ) 
	{
	// Do not highlight in mobile-ar

	if ( controller.userData.targetRayMode === 'screen' ) return;

	// Do not highlight when already selected

	if ( controller.userData.selected !== undefined ) return;

//	const line = controller.getObjectByName( 'line' );
	const intersections = getIntersections( controller );

	if ( intersections.length > 0 ) 
		{
		const intersection = intersections[ 0 ];

		const object = intersection.object;
		object.material.emissive.r = 1;
		intersected.push( object );

//		line.scale.z = intersection.distance;
		} 
	else 
		{
//		line.scale.z = 5;
		}
	}

export function 
cleanIntersected() 
	{
	while ( intersected.length ) 
		{
		const object = intersected.pop();
		object.material.emissive.r = 0;
		}
	}

// ------------------------------------------------------------------------
