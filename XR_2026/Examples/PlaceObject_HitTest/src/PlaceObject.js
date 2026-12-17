import * as THREE from 'three';
import * as SkeletonUtils from 'three/jsm/utils/SkeletonUtils.js';
import { XRButton } from './XRButton_local.js';

import MakeSelect, { PlaceBut, PolySel, Panel, SelPanel } from './DOM_Layer.js' ;
import LoadObjects from './LoadObjects.js' ;
import { onSelectStart, onSelectEnd, 
	DeSelContr, intersectObjects, cleanIntersected } 
	from './Controllers.js' ;

let container;
let camera, scene, renderer;
export const mixers = [] ;
export let controller1, controller2;

const timer = new THREE.Timer();
			timer.connect( document );

export let WholeSceneGrp = null;
let WholeObjGrp = [];

let reticle, reticleRoot; // A grid or pattern used to establish scale and/or position. 

let hitTestSource = null;
let hitTestSourceRequested = false;
let GlobalScale = 0.01 ;

export let SelectedObj = null ;

export function
AssignSelectedObject(value)
  {
	SelectedObj = value ;
	}

MakeSelect("PolySel") ;

// -------------------------------------------------------------------------

PlaceBut.addEventListener('beforexrselect', (evt) => 
	{
	evt.preventDefault(); // Suppress XR select events
	console.log("beforexrselect ButClick") ;
	});

PlaceBut.addEventListener('click', (event) => 
	{
	if ( reticleRoot.visible ) 
		{
		DeSelContr(controller1) ;
		DeSelContr(controller2) ;

		PlaceObject() ;

	  console.log("Placed", PolySel.selectedIndex); // show the selected index
		}
	});

Panel.addEventListener('beforexrselect', (evt) => 
	{
	evt.preventDefault(); // Suppress XR select events
	console.log("beforexrselect Panel") ;
	});

PolySel.addEventListener('beforexrselect', (evt) => 
	{
	evt.preventDefault(); // Suppress XR select events
	console.log("beforexrselect PolySel") ;
	});

// --------------------------------------------------------------------

function 
PlaceObject() 
	{
	const leMatrix = reticleRoot.matrix.clone() ;

	if (WholeObjGrp[PolySel.selectedIndex].userData.Animated)
		SelectedObj = SkeletonUtils.clone(WholeObjGrp[PolySel.selectedIndex]) ;
		//SelectedObj = WholeObjGrp[PolySel.selectedIndex].clone();
	else
		SelectedObj = WholeObjGrp[PolySel.selectedIndex].clone(); 
	console.log("SelectedObj", SelectedObj)

	// Get pos, rot And Scale From reticle Matrix
	leMatrix.decompose( SelectedObj.position, SelectedObj.quaternion, SelectedObj.scale );

	if (WholeObjGrp[PolySel.selectedIndex].userData.Animated)
	  SelectedObj.scale.setScalar( 0.1 ) ;
	else
	  SelectedObj.scale.setScalar( GlobalScale ) ;
	SelectedObj.visible = true;
	SelectedObj.updateMatrix();

	WholeSceneGrp.add( SelectedObj );
	SelectedObj = null ;
	}

async function 
init() 
{
container = document.createElement( 'div' );
document.body.appendChild( container );

scene = new THREE.Scene();

camera = new THREE.PerspectiveCamera( 70, window.innerWidth / window.innerHeight, 0.01, 20 );

const light = new THREE.HemisphereLight( 0xffffff, 0xbbbbff, 3 );
light.position.set( 0.5, 1, 0.25 );
scene.add( light );

// --------------------------------------------------------------------

WholeSceneGrp = new THREE.Group();
scene.add( WholeSceneGrp );

// --------------------------------------------------------------------

LoadObjects(WholeObjGrp) ;

PlaceBut.style.visibility = "hidden" ;
//PlaceBut.style.visibility = "visible" ;

// --------------------------------------------------------------------

renderer = new THREE.WebGLRenderer( { antialias: true, alpha: true } );
renderer.setPixelRatio( window.devicePixelRatio );
renderer.setSize( window.innerWidth, window.innerHeight );
renderer.setAnimationLoop( animate );
renderer.xr.enabled = true;
container.appendChild( renderer.domElement );

const overlayContainer = document.getElementById('overlay');

// Configure WebXR options
const sessionInit = 
{
requiredFeatures: ['hit-test'],
optionalFeatures: ['dom-overlay'],
domOverlay: { root: overlayContainer }
};

document.body.appendChild( XRButton.createButton( renderer, sessionInit ) );

// --------------------------------------------------------------------

controller1 = renderer.xr.getController( 0 );
controller1.addEventListener( 'selectstart', onSelectStart );
controller1.addEventListener( 'selectend', onSelectEnd );
scene.add( controller1 );

controller2 = renderer.xr.getController( 1 );
controller2.addEventListener( 'selectstart', onSelectStart );
controller2.addEventListener( 'selectend', onSelectEnd );
scene.add( controller2 );

// Create Reticle --------------------------------------------------

reticleRoot = new THREE.Object3D();

reticle = new THREE.Mesh(
	new THREE.RingGeometry( 0.15, 0.2, 32 ).rotateX( -Math.PI / 2 ),
	new THREE.MeshBasicMaterial()
	);

//reticle.rotation.x = -Math.PI * 0.5;
reticleRoot.add(reticle);

const axes = new THREE.AxesHelper(1);
reticleRoot.add(axes);

reticleRoot.matrixAutoUpdate = false;
reticleRoot.visible = false;

scene.add( reticleRoot );

window.addEventListener( 'resize', onWindowResize );
} // Init()

function 
onWindowResize() 
	{
	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();

	renderer.setSize( window.innerWidth, window.innerHeight );
	}

init();

// ----------------------------------------------------------------------

function 
animate( timestamp, frame ) 
	{
  timer.update();

	const delta = timer.getDelta();

	for ( let i = 0; i < mixers.length; i ++ ) 
		{
		mixers[ i ].update( delta );
  	}

	cleanIntersected();

	intersectObjects( controller1 );
	intersectObjects( controller2 );

	if ( frame ) 
		{
		const referenceSpace = renderer.xr.getReferenceSpace();
		const session = renderer.xr.getSession();

		if ( hitTestSourceRequested === false ) 
			{
			session.requestReferenceSpace( 'viewer' )
			.then( function ( referenceSpace ) 
				{
				session.requestHitTestSource( { space: referenceSpace } )
				.then( function ( source ) 
					{
					hitTestSource = source;
					} );
				} );

			session.addEventListener( 'end', function () 
				{
				hitTestSourceRequested = false;
				hitTestSource = null;
				} );

			hitTestSourceRequested = true;
			}

		if (SelPanel.style.display === "none")
			{
			reticleRoot.visible = false ; // Need To Turn It Off If Its On
			}
		else if ( hitTestSource ) 
			{
			const hitTestResults = frame.getHitTestResults( hitTestSource );

			if ( hitTestResults.length ) 
				{
				const hit = hitTestResults[0];
				const firstHit = hit.getPose( referenceSpace ).transform
					.matrix ;

				reticleRoot.matrix.fromArray( firstHit );
				reticleRoot.visible = true;
				PlaceBut.style.visibility = "visible" ;
				} 
			else 
				{
				reticleRoot.visible = false;
				PlaceBut.style.visibility = "hidden" ;
				}
			}

		} // End Frame

	//PlaceBut.style.visibility = reticleRoot.visible ? "visible" : "hidden" ;
	renderer.render( scene, camera );
	}

// ----------------------------------------------------------------------