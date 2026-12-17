// Here We Have The Actual Headers For The Application

import * as THREE from 'three';

import { XRControllerModelFactory } 
  from 'three/jsm/webxr/XRControllerModelFactory.js';

import { FirstPersonControls } from 'three/jsm/controls/FirstPersonControls.js';

// Shared Modules

import { Globs } from 'Shared/Globs.js';

import { VRButton } from 'Shared/MyVRButton.js' ;

//import { EventListeners, onWindowResize } 
//  from 'Shared/HandlePointer2DInput.js' ;

//import { ControllerCallBack, InitController, DeSelectObject } 
//  from 'Shared/HandleNativeControllerInput.js' ;

//import { GamePadCallBack } 
//  from 'Shared/HandleGamePadControllerInput.js' ;

document.title = "Audio Test" ;

// The Scene ----------------------------------------------------------------

			let camera, controls, scene, light;

			let material1, material2, material3;

			let analyser1, analyser2, analyser3;

			const timer = new THREE.Timer();
			timer.connect( document );

			const startButton = document.getElementById( 'startButton' );
			startButton.addEventListener( 'click', init );

Globs.sceneRadius = 500 * Globs.GlobalScale ;
Globs.AvatarHeight = 1.8 ;

Globs.CGiniPos = new THREE.Vector3(0, 0, 0).multiplyScalar(Globs.GlobalScale) ;
Globs.CGiniRot = .001*Globs.Pi ; // Make Close To But Greater Than Zero

let group = null ; // Used For 3D GUI

const keyStates = {};

// --- camera ---------------------------------------------------------------

//const camera = new THREE.PerspectiveCamera();
Globs.camera.name = "Camera" ;
Globs.camera.rotation.order = 'YXZ';
Globs.camera.far = 1000;
Globs.camera.position.set(0, Globs.AvatarHeight, 0)
Globs.camera.rotation.set(0, 0, 0) ;

// CameraGroup And Rig -------------------------------------------------------------------

function
MoveCamGroup(NewCamPos)
  {
  Globs.CameraGroup.position.copy(NewCamPos);
  }

function
RotCamGroup(NewCamRot)
  {
  const EulerAngle = new THREE.Euler( 0, NewCamRot, 0, Globs.RotationOrder  );
  Globs.CameraGroup.setRotationFromEuler(EulerAngle) ;
  }

Globs.CameraGroup = new THREE.Group();
Globs.scene.add(Globs.CameraGroup);

MoveCamGroup(Globs.CGiniPos);
RotCamGroup(Globs.CGiniRot) ;

// Add Camera
Globs.CameraGroup.add(Globs.camera);

// --------------------------------------------------------------------------
// The Init Function ----------------------------------------------
function init() 
  {
				const overlay = document.getElementById( 'overlay' );
				overlay.remove();

				const listener = new THREE.AudioListener();
				Globs.camera.add( listener );

				scene = new THREE.Scene();
				scene.fog = new THREE.FogExp2( 0x000000, 0.0025 );

				const sphere = new THREE.SphereGeometry( 20, 32, 16 );

				material1 = new THREE.MeshPhongMaterial( { color: 0xffaa00, flatShading: true, shininess: 0 } );
				material2 = new THREE.MeshPhongMaterial( { color: 0xff2200, flatShading: true, shininess: 0 } );
				material3 = new THREE.MeshPhongMaterial( { color: 0x6622aa, flatShading: true, shininess: 0 } );

				// sound spheres

				const mesh1 = new THREE.Mesh( sphere, material1 );
				mesh1.position.set( - 250, 30, 0 );
				Globs.scene.add( mesh1 );

				const sound1 = new THREE.PositionalAudio( listener );
				const songElement = document.getElementById( 'song' );
				sound1.setMediaElementSource( songElement );
				sound1.setRefDistance( 20 );
				songElement.play();
				mesh1.add( sound1 );

				//

				const mesh2 = new THREE.Mesh( sphere, material2 );
				mesh2.position.set( 250, 30, 0 );
				Globs.scene.add( mesh2 );

				const sound2 = new THREE.PositionalAudio( listener );
				const skullbeatzElement = document.getElementById( 'skullbeatz' );
				sound2.setMediaElementSource( skullbeatzElement );
				sound2.setRefDistance( 20 );
				skullbeatzElement.play();
				mesh2.add( sound2 );

				//

				const mesh3 = new THREE.Mesh( sphere, material3 );
				mesh3.position.set( 0, 30, - 250 );
				Globs.scene.add( mesh3 );

				const sound3 = new THREE.PositionalAudio( listener );
				const oscillator = listener.context.createOscillator();
				oscillator.type = 'sine';
				oscillator.frequency.setValueAtTime( 144, sound3.context.currentTime );
				oscillator.start( 0 );
				sound3.setNodeSource( oscillator );
				sound3.setRefDistance( 20 );
				sound3.setVolume( 0.0 );
				mesh3.add( sound3 );

				// analysers

				analyser1 = new THREE.AudioAnalyser( sound1, 32 );
				analyser2 = new THREE.AudioAnalyser( sound2, 32 );
				analyser3 = new THREE.AudioAnalyser( sound3, 32 );

				// global ambient audio

				const sound4 = new THREE.Audio( listener );
				const utopiaElement = document.getElementById( 'utopia' );
				sound4.setMediaElementSource( utopiaElement );
				sound4.setVolume( 0.5 );
				utopiaElement.play();

				// ground

				const helper = new THREE.GridHelper( 1000, 10, 0x444444, 0x444444 );
				helper.position.y = 0.1;
				Globs.scene.add( helper );

				//

				const SoundControls = function () {

					this.master = listener.getMasterVolume();
					this.firstSphere = sound1.getVolume();
					this.secondSphere = sound2.getVolume();
					this.thirdSphere = sound3.getVolume();
					this.Ambient = sound4.getVolume();

				};

				const GeneratorControls = function () {

					this.frequency = oscillator.frequency.value;
					this.wavetype = oscillator.type;

				};

				//const gui = new GUI();
				const soundControls = new SoundControls();
				const generatorControls = new GeneratorControls();
				//const volumeFolder = gui.addFolder( 'sound volume' );
				//const generatorFolder = gui.addFolder( 'sound generator' );

				/*volumeFolder.add( soundControls, 'master' ).min( 0.0 ).max( 1.0 ).step( 0.01 ).onChange( function () {

					listener.setMasterVolume( soundControls.master );

				} );
				volumeFolder.add( soundControls, 'firstSphere' ).min( 0.0 ).max( 1.0 ).step( 0.01 ).onChange( function () {

					sound1.setVolume( soundControls.firstSphere );

				} );
				volumeFolder.add( soundControls, 'secondSphere' ).min( 0.0 ).max( 1.0 ).step( 0.01 ).onChange( function () {

					sound2.setVolume( soundControls.secondSphere );

				} );

				volumeFolder.add( soundControls, 'thirdSphere' ).min( 0.0 ).max( 1.0 ).step( 0.01 ).onChange( function () {

					sound3.setVolume( soundControls.thirdSphere );

				} );
				volumeFolder.add( soundControls, 'Ambient' ).min( 0.0 ).max( 1.0 ).step( 0.01 ).onChange( function () {

					sound4.setVolume( soundControls.Ambient );

				} );
				volumeFolder.open();
				generatorFolder.add( generatorControls, 'frequency' ).min( 50.0 ).max( 5000.0 ).step( 1.0 ).onChange( function () {

					oscillator.frequency.setValueAtTime( generatorControls.frequency, listener.context.currentTime );

				} );
				generatorFolder.add( generatorControls, 'wavetype', [ 'sine', 'square', 'sawtooth', 'triangle' ] ).onChange( function () {

					oscillator.type = generatorControls.wavetype;

				} );

				generatorFolder.open();*/

				//
				//

				controls = new FirstPersonControls( Globs.camera, renderer.domElement );

				controls.movementSpeed = 70;
				controls.lookSpeed = 0.2;
				controls.lookVertical = false;

window.addEventListener( 'resize', onWindowResize );

  }

// -------------------------------------------------------------------------------

Globs.Objects = [] ;
Globs.NonClickableObjects = [] ;

Globs.LastSelObj = null ;

Globs.Squeezing = false ;

const RenderCanvas = document.querySelector('canvas');

const renderer = new THREE.WebGLRenderer(
  { canvas: RenderCanvas, antialias: true, alpha: true });

renderer.xr.enabled = true;

renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = true;
renderer.useLegacyLights = false;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.localClippingEnabled = false;
renderer.toneMapping = THREE.ReinhardToneMapping;

Globs.renderer = renderer ;

THREE.ColorManagement.enabled = true ;

Globs.scene.name = "Audio Test" ;
Globs.scene.background = new THREE.Color( 0x0f0f0f );

// --------------------------------------------------------------------------
// Call Backs In XR Frame Loop ----------------------------------------------

const rafCallbacks = new Set();

// Handle GamePad On VR-Ctrl'er : HandleGamePadControllerInput.js
//rafCallbacks.add( GamePadCallBack ) ; 
// Handle Select, Squeeze, Fishing On VR-Ctrl'er : HandleNativeControllerInput.js
//rafCallbacks.add( ControllerCallBack ) ;

// --------------------------------------------------------------------------
// --- The Animation Loop ---------------------------------------------------
// --------------------------------------------------------------------------

Globs.mixers = [];

const TheTime = new THREE.Timer();

// time Elapsed In MilliSecs
// frame Appears To Be Undefined
Globs.renderer.setAnimationLoop( function (time, frame) 
  {
	TheTime.update();
  const delta = TheTime.getDelta();

				controls.update( delta );

				//material1.emissive.b = analyser1.getAverageFrequency() / 256;
				//material2.emissive.b = analyser2.getAverageFrequency() / 256;
				//material3.emissive.b = analyser3.getAverageFrequency() / 256;
    
  rafCallbacks.forEach(cb => cb(time, frame, delta));

  Globs.renderer.render(Globs.scene, Globs.camera);
  });

//onWindowResize();
//EventListeners("Add") ;

//Globs.renderer.render(Globs.scene, Globs.camera);

// ------------------------------------------------------------------------------------

console.log("CGiniPos", Globs.CGiniPos) ;
console.log("CameraGroup", Globs.CameraGroup) ;

let audioObj = null ;

// ------------------------------------------------------------------------------
//-- CallBack From Enter VR Button OnClick Function In MyVRButton.js ------------

function
EnterXrButPressed(Action)
  {console.log("Action",Action);
  if (Action === "Start")
    {
    // We Dont Need The MousePointer Handlers In XR
    //EventListeners("Remove") ;

    if (group != null)
      {
      group.listenToPointerEvents( Globs.renderer, Globs.camera );
      group.listenToXRControllerEvents( Globs.XR_Ctrl1 );
      group.listenToXRControllerEvents( Globs.XR_Ctrl2 );
      //gui.domElement.style.visibility = 'hidden';
      }

    // We Need A User Action To Start The Sound
    if (audioObj === null)
      {
      try
        {
        audioObj = new AudioObj() ;
        Globs.camera.add( audioObj.Listener );
        }
      catch
        {
        console.log("No Audio Class !")  
        }
      }
    } 
  else if (Action === "End")
    {
    const EulerAngle = new THREE.Euler( 0, 0, 0, Globs.RotationOrder  ); // Reset camera Dir.
    Globs.camera.setRotationFromEuler(EulerAngle) ;

    audioObj.stopAllSounds() ;

    if (group !== null)
      {
      group.disconnectionPointerEvents() ;
      group.disconnectXrControllerEvents() ;
      //gui.domElement.style.visibility = 'visible';
      }

    EventListeners("Add") ; // Put Mouse EventListeners Back On
    }

  console.log("Globs.CameraGroup.position",Action,Globs.CameraGroup.position);
  }

// --------------------------------------------------------------------------
// Append 'Enter XR' But to Document ----------------------------------------

document.body.appendChild( VRButton.createButton( Globs.renderer, EnterXrButPressed, 
  {
  } ) );

// ------------------------------------------------------------------------------

// --------------------------------------------------------------------------
// SetUp The XR_Controllers -------------------------------------------------

// Object Intersection Lines ------------------------------------------------
const materialL = new THREE.LineBasicMaterial({ color: 0x4444ff });
const geometryL = new THREE.BufferGeometry()
  .setFromPoints( [ new THREE.Vector3( 0, 0, 0 ), new THREE.Vector3( 0, 0, - 5 ) ] );

Globs.LineMatCol = 0x4444ff ;

const line = new THREE.Line( geometryL, materialL );
line.material.color.setHex(Globs.LineMatCol) ;
line.name = 'line';
line.scale.z = 15;
          
const controllerModelFactory = new XRControllerModelFactory();

const XR_Controllers = [0, 1].map(function (index) 
  {
  const controller = Globs.renderer.xr.getController(index);
  controller.name = "controller "+index ;

  //InitController(controller) ;
    
  Globs.CameraGroup.add(controller);

  const controllerGrip = Globs.renderer.xr.getControllerGrip(index);
  controllerGrip.name = "controllerGrip "+index ;
  const CtrlModel = controllerModelFactory.createControllerModel( controllerGrip );
    
  controllerGrip.add( CtrlModel );
    
  Globs.CameraGroup.add( controllerGrip );

  return { grip: controllerGrip, controller }
  });

Globs.XR_Ctrl1 = XR_Controllers[0].controller ;
Globs.XR_Ctrl2 = XR_Controllers[1].controller;

Globs.XR_Ctrl1.add( line.clone() );
Globs.XR_Ctrl2.add( line.clone() );

XR_Controllers[0].grip;
XR_Controllers[1].grip;

// End Of The Scene SetUp ---------------------------------------------------
// --------------------------------------------------------------------------

// Lights ----------------------------------------------------------------------

const hemiLight = new THREE.HemisphereLight( 200 ); // HemiSphere Light Covering Scene
hemiLight.color.setHSL( 0.6, 1, 0.6 ); // SkyColor
hemiLight.groundColor.setHSL( 0.02, 1, 0.75 );
hemiLight.position.set( 0, 0, 0 ).multiplyScalar(Globs.GlobalScale) ;
Globs.scene.add( hemiLight );
//const hemiLightHelper = new THREE.HemisphereLightHelper( hemiLight, 500 );
//scene.add( hemiLightHelper );

const SpotPosi = // Yellowish Sun Light From Above
  new THREE.Vector3( 0, 0.9 * Globs.sceneRadius, 0 ).multiplyScalar(Globs.GlobalScale) ;

const spotLight = new THREE.SpotLight( 0xDDDDDD, 0.8 ); // Greyish Sun SpotLight -------
spotLight.position.copy(SpotPosi) ;

spotLight.castShadow = true;

spotLight.shadow.mapSize.width = 4096; //8192 ;
spotLight.shadow.mapSize.height = 4096; //8192 ;
spotLight.shadow.bias = -0.001 ;

spotLight.shadow.camera.near = 10 * Globs.GlobalScale ;
spotLight.shadow.camera.far = 1000 * Globs.GlobalScale ;

spotLight.penumbra = 0.25;
spotLight.angle = 0.5;
spotLight.intensity = 200 * Globs.GlobalScale;
spotLight.decay = 0.5 ;
//spotLight.add(new THREE.SpotLightHelper(spotLight)) ;
Globs.scene.add( spotLight ); 

const light2 = new THREE.AmbientLight(0xffffff); // Ambient Light To Whole Scene ---
light2.intensity = 0.4;
//Globs.scene.add(light2);

//-- Adjust Camera Group -------------------------------------------------------------

// CamGroup Initial Position
MoveCamGroup(new THREE.Vector3(0, 0, 2).multiplyScalar(Globs.GlobalScale)) ;
RotCamGroup(Globs.CGiniRot) ;

// The Green Floor -------------------------------------------------------------------
    
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(Globs.sceneRadius * 2, Globs.sceneRadius * 2, 35, 35),
  new THREE.MeshStandardMaterial( {
    color: 0x008800,
    roughness: 1.0,
    metalness: 0.0,
    wireframe: false//, opacity: 0.5, transparent: true
  } ));
floor.rotation.x = -Globs.HalfPi ;
floor.name = 'floor';
floor.receiveShadow = true;
Globs.scene.add(floor);

// Load Sounds -----------------------------------------------------------------
//-------------------------------------------------------------------------------

class AudioObj
  {
  audioListener ;

  constructor()
    {
    this.audioListener = new THREE.AudioListener() ; 

    // create an ambient audio source
    this.sound = new THREE.Audio( this.audioListener ) ;
    this.audioLoader = new THREE.AudioLoader() ;
    this.loadSound(this.audioLoader, './assets/Sounds/BackgroundMusic.ogg', this.sound, true, 0.03, true) ;

    this.sound2l = new THREE.PositionalAudio( this.audioListener );
    this.audioLoader2l = new THREE.AudioLoader() ;
    this.loadSound(this.audioLoader2l, './assets/Sounds/ping_pong.mp3', this.sound, false, 0.5, false) ;

    this.sound2r = new THREE.PositionalAudio( this.audioListener );
    this.audioLoader2r = new THREE.AudioLoader() ;
    this.loadSound(this.audioLoader2r, './assets/Sounds/ping_pong.mp3', this.sound, false, 0.5, false) ;

    this.sound3  = new THREE.PositionalAudio( this.audioListener );
    this.audioLoader3 = new THREE.AudioLoader() ;
    this.loadSound(this.audioLoader3, './assets/Sounds/ParrotCooCalm.ogg', this.sound, false, 1, false) ;
    }

  get Listener()
    {
    return this.audioListener ;
    }

  loadSound(theAudioLoader, theFile, theAudio, loop, vol, play)
    {
    // load a sound and set it as the Audio object's buffer
    
    theAudioLoader.load( theFile, function( buffer ) 
      {
      theAudio.setBuffer( buffer );
      theAudio.setLoop( loop );
      theAudio.setVolume( vol );
      if (play)
        theAudio.play();
      });
    }

  stopAllSounds()
    {        
    if (this.sound.isPlaying)
      this.sound.stop() ;

    if (this.sound3.isPlaying)
      this.sound3.stop() ;
    }
  }

			function onWindowResize() {

				Globs.camera.aspect = window.innerWidth / window.innerHeight;
				Globs.camera.updateProjectionMatrix();

				renderer.setSize( window.innerWidth, window.innerHeight );

			}
onWindowResize();
init();
// ---------------------------------------------------------------------------

console.log("navigator.xr", navigator.xr) ;
console.log("renderer.xr", Globs.renderer.xr) ;
console.log("ModelGroup", Globs.ModelGroup) ;
console.log("SceneBBox : ", Globs.getObjectSize(Globs.ModelGroup));

// --------------------------------------------------------------------------