// Here We Have The Actual Headers For The Application

import * as THREE from 'three';

import { PositionalAudioHelper } from 'three/jsm/helpers/PositionalAudioHelper.js';

import { GLTFLoader } from 'three/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/jsm/utils/SkeletonUtils.js';

import { XRControllerModelFactory } from 'three/jsm/webxr/XRControllerModelFactory.js';

import { createText } from 'three/jsm/webxr/Text2D.js';

import { RoundedBoxGeometry } from 'three/jsm/geometries/RoundedBoxGeometry.js';

import { LightProbeGridWebGL } from 'three/jsm/lighting/LightProbeGridWebGL.js';
import { LightProbeGridHelperWebGL } from 'three/jsm/helpers/LightProbeGridHelperWebGL.js';

// Shared Non THREE Modules

import { Globs } from 'Shared/Globs.js';

import { VRButton } from 'Shared/MyVRButton.js' ;

import { EventListeners, onWindowResize } 
  from 'Shared/HandlePointer2DInput.js' ;

import { InitController, DeSelectObject } 
  from 'Shared/HandleNativeControllerInput.js' ;

import { GamePadCallBack } 
  from 'Shared/HandleGamePadControllerInput.js' ;

import { PlayerCapsule } from 'Shared/PlayerCapsule.js';

import { DressObject } from 'Shared/DressObject.js';

import { NameTagPanel } from 'Shared/TextPanels.js';

// NB! Shoold Not Be In Shared/ . It's Very Local !
import { SomaSolved, SetSomaSolved, SomaGroup, LoadSomaPieces } from 'Shared/SomaCube.js';
//import { SomaSolved, SetSomaSolved, SomaGroup, LoadSomaPieces } from './SomaCube.js';

document.title = "XR Menger" ;

// The Scene ----------------------------------------------------------------

Globs.sceneRadius = 500 * Globs.GlobalScale ;
Globs.AvatarHeight = 1.8 ;

Globs.CGiniPos = new THREE.Vector3(0, 0, 0).multiplyScalar(Globs.GlobalScale) ;
Globs.CGiniRot = .001*Globs.Pi ; // Make Close To But Greater Than Zero

//let group = null ; // Used For 3D GUI

const keyStates = {};

Globs.playerCapVisible = false ;

const scene = new THREE.Scene() ;
scene.name = "XrScene" ;
scene.background = new THREE.Color( 0x0f0f0f );

let HorseObj ;
let HintCardObj ;

SomaGroup.scale.set(1, 1, 1) ;
scene.add(SomaGroup) ;

// --- camera ---------------------------------------------------------------

//const camera = new THREE.PerspectiveCamera();
Globs.camera.name = "Camera" ;
Globs.camera.rotation.order = 'YXZ';
Globs.camera.far = 1000;
Globs.camera.position.set(0, Globs.AvatarHeight, 0)
Globs.camera.rotation.set(0, 0, 0) ;

// --- Player Capsule ---------------------------------------------------------------
// Capsule Moves Freely. Maybe Attache To CameraGroup In Future !!?

const PlayerCapsStart = new THREE.Vector3(0, 0, 0) ;
const PlayerCapsEnd = new THREE.Vector3( 0, Globs.AvatarHeight, 0 ) ;
const PlayerCapsRad = 0.30 * Globs.GlobalScale ;

const playerCapsule = new PlayerCapsule( PlayerCapsStart, PlayerCapsEnd, PlayerCapsRad) ;

//-- Are We In VR Session Sphere Indicator -----------------------------------------------
const InSesGeo = new THREE.SphereGeometry( 0.05, 32, 16 ) ;
const InSesMat = new THREE.MeshBasicMaterial( { color : 0xff0000 }) ;
const InSesSph = new THREE.Mesh(InSesGeo, InSesMat) ;
const CapsH = 0.5 * (PlayerCapsEnd.y - PlayerCapsStart.y) ;
InSesSph.position.set( 0, 0.5 * CapsH+PlayerCapsRad, 0 ) ;
InSesSph.visible = Globs.playerCapVisible ;

// CameraGroup And Rig -------------------------------------------------------------------

function
MoveCamGroup(NewCamPos)
  {
  Globs.CameraGroup.position.copy(NewCamPos);
  }

function
RotCamGroup(NewCamRot)
  {
  //Globs.CameraGroup.rotation.y = NewCamRot ;
  const EulerAngle = new THREE.Euler( 0, NewCamRot, 0, Globs.RotationOrder  );
  Globs.CameraGroup.setRotationFromEuler(EulerAngle) ;
  }

Globs.CameraGroup = new THREE.Group();
scene.add(Globs.CameraGroup);
scene.add(Globs.RotGroup);
Globs.RotGroup.name = "RotateAroundGroup" ;


MoveCamGroup(Globs.CGiniPos);
RotCamGroup(Globs.CGiniRot) ;

// Add Camera
Globs.CameraGroup.add(Globs.camera);

// Add playerCapsule
Globs.CameraGroup.add(playerCapsule.playerCapsGeo); // NB ! Fix Capsule Object

// Add In/Out Session Indicator Helper
playerCapsule.playerCapsGeo.add(InSesSph);

// -------------------------------------------------------------------------------

Globs.NonClickableObjects = [] ;

Globs.ModelGroup = new THREE.Group() ; 
Globs.ModelGroup.name = "ModelGroup" ;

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
//renderer.toneMapping = THREE.ACESFilmicToneMapping;

Globs.renderer = renderer ;

THREE.ColorManagement.enabled = true ;

// --------------------------------------------------------------------------
// Call Backs In XR Frame Loop ----------------------------------------------
  
function 
PlayerCollideCallBackInter(timestamp, delta)
  {
  // Can Not Use This As CallBack. Must Pack It In An Intermediate Function ?
  playerCapsule.PlayerCollideCallBack(timestamp, delta) ; 
  }

const rafCallbacks = new Set();

// Handle GamePad On VR-Ctrl'er : HandleGamePadControllerInput.js
// A Session Might Loose One Or More inputSources So We Check Continuously In AnimationLoop
rafCallbacks.add( GamePadCallBack ) ; 

// Handle Player Capsule Navigation, Object Collision : PlayerCapsule.js
//rafCallbacks.add( PlayerCollideCallBackInter ) ; // We Don't Use Collis Detect Yet !!?

// --------------------------------------------------------------------------
// --- The Animation Loop ---------------------------------------------------
// --------------------------------------------------------------------------

Globs.mixers = [];

const TheTime = new THREE.Timer();
//TheTime.connect( document );

InSesSph.material.color.setHex(0xff0000) ;
let Presenting = false ;
let ChangeToPresent = true ;

let SomaAnimStart = null ;
let SomaAnimPlayed = false ;

// time : Elapsed Time In MilliSecs
Globs.renderer.setAnimationLoop( 
function (time) 
  {
	TheTime.update();
  const delta = TheTime.getDelta();

  if (HorseObj)
    {
    const Phase = (0.25 * TheTime.getElapsed() * Math.PI) % Globs.Pi2 ;

    HorseObj.position.set(10 * Math.cos(Phase)+0, 0.1, 10 * Math.sin(Phase)+0);
    HorseObj.rotation.set(0, -0.5 * Math.PI - Phase, 0);
    }

	for ( let i = 0; i < Globs.mixers.length; i ++ ) 
    {
		Globs.mixers[ i ].update( delta ) ;
		}
    
  rafCallbacks.forEach(cb => cb(time, delta));

  if (!SomaAnimPlayed && SomaSolved)
    {
    if (SomaAnimStart === null) 
      {
      SomaAnimStart = TheTime.getElapsed() ;
      // Deselect All Somas So We Dont Restart The Animation
      DeSelectObject(Globs.LastSelObj) ;
      }
    if (TheTime.getElapsed() - SomaAnimStart > 10)
      {
      SetSomaSolved(false) ;
      SomaAnimPlayed = true ;
      // Deselect All Somas So We Dont Restart The Animation
      DeSelectObject(Globs.LastSelObj) ;
      }
    SomaGroup.rotation.x += Globs.QuarterPi * delta ;
    SomaGroup.rotation.y += Globs.QuarterPi * delta ;
    SomaGroup.rotation.z += Globs.QuarterPi * delta ;
    }

  // Only Change Color Once Per Change Of State
  Presenting = Globs.renderer.xr.isPresenting ;
  if (ChangeToPresent && Presenting)
    {
    InSesSph.material.color.setHex(0x00ff00) ;
    ChangeToPresent = false ;
    }

  if (!ChangeToPresent && !Presenting)
    {
    InSesSph.material.color.setHex(0xff0000) ;
    ChangeToPresent = true ;
    EnterXrButPressed("End")
    }

  Globs.renderer.render(scene, Globs.camera);
  }); // Animation Loop CallBack Function

onWindowResize();
EventListeners("Add") ;

Globs.renderer.render(scene, Globs.camera);

// ------------------------------------------------------------------------------------

console.log("CGiniPos", Globs.CGiniPos) ;
console.log("CameraGroup", Globs.CameraGroup) ;

// ------------------------------------------------------------------------------
//-- CallBack From Enter VR Button OnClick Function In MyVRButton.js ------------

function
EnterXrButPressed(Action)
  {console.log("Action",Action);
  if (Action === "Start")
    {
    Globs.audioObj.sound[2].play() ;

    // We Dont Need The MousePointer Handlers In XR
    EventListeners("Remove") ;
    } 
  else if (Action === "End")
    {
    const EulerAngle = new THREE.Euler( 0, 0, 0, Globs.RotationOrder  ); // Reset camera Dir.
    Globs.camera.setRotationFromEuler(EulerAngle) ;

    Globs.audioObj.stopAllSounds() ;

    EventListeners("Add") ; // Put Mouse EventListeners Back On Line
    }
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

  InitController(controller) ; // Handle Select And Squeeze Events
    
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

// Hemis Don't Cast Shadows !
const hemiLightScene = new THREE.HemisphereLight( 200 ); // HemiSphere Light Covering Scene
hemiLightScene.color.setHSL( 0.6, 1, 0.6 ); // SkyColor
hemiLightScene.groundColor.setHSL( 0.02, 1, 0.75 );
hemiLightScene.position.set( 0, 0, 0 ).multiplyScalar(Globs.GlobalScale) ;
//const hemiLightSceneHelper = new THREE.HemisphereLightHelper( hemiLightScene, 500 );

//-- Yellowish Sun Light From Above -----------------------------------------------------

const SpotPosi = 
  new THREE.Vector3( 0, 0.9 * Globs.sceneRadius, 0 ).multiplyScalar(Globs.GlobalScale) ;
console.log("SpotPosi",SpotPosi);

const SpotSphere = new THREE.CircleGeometry(5, 16); // Fake Sun Disc Object
const SpotObject = new THREE.Mesh( SpotSphere, 
  new THREE.MeshBasicMaterial( {
    color: 0xffff88,
    wireframe : false
    } ) );

SpotObject.rotation.set(0.5*Globs.Pi, 0, 0);
SpotObject.position.copy(SpotPosi) ;
SpotObject.castShadow = false;
scene.add( SpotObject );

const SunSpot = new THREE.SpotLight( 0xDDDDDD, 0.8 ); // Greyish Sun SunSpot -------
SunSpot.position.copy(SpotPosi) ; console.log("SunSpot.position",SunSpot.position);
SunSpot.target.position.set(0, -0.1, -2) ;

SunSpot.castShadow = true;

SunSpot.shadow.mapSize.width = 1024 ; //2048 ; //8192 ;
SunSpot.shadow.mapSize.height = 1024 ; //2048 ; //8192 ;
SunSpot.shadow.bias = -0.001 ;

SunSpot.shadow.camera.near = 0.5 * Globs.sceneRadius * Globs.GlobalScale ;
SunSpot.shadow.camera.far = 1.1 * Globs.sceneRadius * Globs.GlobalScale ;

SunSpot.angle = 0.025 * Globs.HalfPi ;
SunSpot.penumbra = 0.1; // [0:1]
SunSpot.intensity = 10 * Globs.GlobalScale;
SunSpot.decay = 0.01 ;
//SunSpot.add(new THREE.SpotLightHelper(SunSpot)) ;

//-- Ambient Light To The Whole Scene -------------------------------------------------------

const AmbientWholeScene = new THREE.AmbientLight(0xf0f0f0); 
AmbientWholeScene.intensity = 0.4;

//-- Light To Lucy Statue

const LucyLight = new THREE.PointLight( 0xf0f0f0, 10, 15, .1 );
LucyLight.position.set( 0.6, 11.5, -11 );
LucyLight.castShadow = true;
LucyLight.shadow.mapSize.setScalar( 256 );
LucyLight.shadow.radius = 10;
LucyLight.shadow.normalBias = - 0.02;
const sphereSize = 0.25;
const pointLightHelperLucy = new THREE.PointLightHelper( LucyLight, sphereSize );

//-- Light Probing -------------------------------------------------------------

let probes, probesHelper;

// Bake light probe volume

async function 
bake( resolution ) 
  {
  if ( probes ) 
    {
    scene.remove( probes );
    probes.dispose();
    }

  probes = new LightProbeGridWebGL( 12, 10, 12, resolution, resolution, resolution );
  probes.position.set( 0, 2.5, -2 );
  probes.bake( renderer, scene, { cubemapSize: 32, near: 0.05, far: 20, bounces: 2 } );
  probes.visible = true ; 
  scene.add( probes ); console.log("Probes", probes) ;

  // Update debug visualization

  if ( ! probesHelper ) 
    {
    probesHelper = new LightProbeGridHelperWebGL( probes );
    probesHelper.visible = false ;
    scene.add( probesHelper );
    } 
  else 
    {
    probesHelper.probes = probes;
    probesHelper.update();
    }
  }

//await bake( 4 ); // Maybe Later For The Baking !

//-- Turn On / Off Lights ------------------------------------------------------------------

scene.add( hemiLightScene );  //scene.add( hemiLightSceneHelper );
scene.add( SunSpot );
scene.add( SunSpot.target ); // add target to the scene
//scene.add(AmbientWholeScene);
scene.add( LucyLight ); //scene.add( pointLightHelperLucy );

//-- Adjust Camera Group -------------------------------------------------------------

// CamGroup Initial Position
MoveCamGroup(new THREE.Vector3(0, 0, 2).multiplyScalar(Globs.GlobalScale)) ;
RotCamGroup(Globs.CGiniRot) ;

//-- Entry VR Welcome Text ---------------------------------------------------------------

function MakePlateMesh( x, y, z, color ) 
  {
  const geometry = new RoundedBoxGeometry( x, y, z, 2, 0.1 );
  const material = new THREE.MeshPhongMaterial( { color: color, opacity: 0.9, transparent: true } );
  const buttonMesh = new THREE.Mesh( geometry, material );
  buttonMesh.castShadow = true;
  buttonMesh.receiveShadow = true;
  return buttonMesh;
  }

const WelcomePlate = MakePlateMesh( 2.0, 0.3, 0.01, 0x355c7d );
WelcomePlate.userData.Platemesh = true ;
const instructionText = [] ;
instructionText[0] = createText( 'Welcome To The Soma Cube Assembly Platform.', 0.08 );
instructionText[1] = createText( 'Have Fun ! (Click To Close)', 0.08 );
WelcomePlate.add( instructionText[0] );
instructionText[0].position.set( 0, 0 + 0.04, 0.0151 );
WelcomePlate.add( instructionText[1] );
instructionText[1].position.set( 0, -0.1 + 0.04, 0.0151 );
WelcomePlate.position.set( 0, Globs.AvatarHeight, -0.0 );
scene.add( WelcomePlate );
Globs.ModelGroup.add( WelcomePlate ) ;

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
floor.castShadow = true;
floor.receiveShadow = true;
scene.add(floor);
//Globs.ModelGroup.add( floor ) ; // Floor Is To Big For This !

Globs.NonClickableObjects.push(floor) ;

// The Floor Plancks -------------------------------------------------------------------

let floorMat = new THREE.MeshStandardMaterial( 
  {
  //roughness: 0.8,
  color: 0xf0f0f0,
  metalness: 0.2,
  bumpScale: 1
  } );

const WrapStyle = THREE.RepeatWrapping;

const textureLoader = new THREE.TextureLoader();

textureLoader.load( './assets/Textures/hardwood2_diffuse.jpg', function ( map ) 
  {
  map.wrapS = WrapStyle;
  map.wrapT = WrapStyle;
  map.anisotropy = 4;
  map.repeat.set( 5, 12 );
  map.colorSpace = THREE.SRGBColorSpace;

  floorMat.map = map;
  floorMat.needsUpdate = true;
  } );

textureLoader.load( './assets/Textures/hardwood2_bump.jpg', function ( map ) 
  {
  map.wrapS = WrapStyle;
  map.wrapT = WrapStyle;
  map.anisotropy = 4;
  map.repeat.set( 5, 12 );

  floorMat.bumpMap = map;
  floorMat.needsUpdate = true;
  } );

textureLoader.load( './assets/Textures/hardwood2_roughness.jpg', function ( map ) 
  {
  map.wrapS = WrapStyle;
  map.wrapT = WrapStyle;
  map.anisotropy = 4;
  map.repeat.set( 5, 12 );

  floorMat.roughnessMap = map;
  floorMat.needsUpdate = true;
  } );

const floorGeometry = new THREE.PlaneGeometry( 24, 24 );
const floorMesh = new THREE.Mesh( floorGeometry, floorMat );
floorMesh.receiveShadow = true;
floorMesh.rotation.x = - Math.PI / 2.0;
floorMesh.position.y = .1;
scene.add( floorMesh );

// Sky Shaders -----------------------------------------------------------------

const skyGeometry = new THREE.SphereGeometry(Globs.sceneRadius, 50, 50, 0, 2 * Math.PI);
const skyMaterial = new THREE.MeshBasicMaterial({
    side: THREE.BackSide,
    wireframe : false,
    depthWrite: false
});

// Nice sky with a bit of dithering to reduce banding.
skyMaterial.onBeforeCompile = function (shader) 
  {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\n#define USE_UV');
    
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `
    #include <common>
    #define USE_UV

    float random (vec2 st) 
      {
      return fract(sin(dot(st.xy, vec2(12.9898,78.233)))* 43758.5453123);
      }
    `);

  shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
    vec4 col1;
    vec4 col2;
    float mixAmount;

    if (vUv.y > 0.5) 
      {
      col1 = vec4( 249, 229, 180, 1 ) / 255.0;
      col2 = vec4( 0, 57, 115, 1 ) / 255.0;
      float newY = (vUv.y - 0.5) * 2.0;
      mixAmount = sqrt(newY)*2.0;
      } 
    else 
      {
      col1 = vec4(0.6,0.6,0.6,1.0);
      }

      vec4 random4 = vec4((random(vUv)-0.5) * (1.4 / 255.0));
      diffuseColor *= mix(col1, col2, mixAmount) + random4;
    `);
  };

const skySphere = new THREE.Mesh(skyGeometry, skyMaterial);
skySphere.name = 'skySphere';
scene.add(skySphere);

// --------------------------------------------------------------------------
// Object Name Tag Panel On Selected Object --------------------------------

Globs.NameTagConsolePlane = new NameTagPanel(300, 128, 40, 1 * Globs.GlobalScale) ;

scene.add(Globs.NameTagConsolePlane.Plane) ;

// Load Sounds -----------------------------------------------------------------
//-------------------------------------------------------------------------------

class AudioObj
  {
  audioListener ;

  sound = [] ;
  audioLoader = [] ;

  constructor()
    {
    this.audioListener = new THREE.AudioListener() ;

    // create an ambient audio source
    this.sound.push(new THREE.Audio( this.audioListener )) ;
    this.audioLoader[0] = new THREE.AudioLoader() ;
    this.loadSound(this.audioLoader[0], './assets/Sounds/BackgroundMusic.ogg', this.sound[0], true, 0.02, true) ;

    this.sound[1] = new THREE.PositionalAudio( this.audioListener ) ;
    this.sound[1].setDirectionalCone( 140, 170, 1 );
    const helper = new PositionalAudioHelper( this.sound[1], 1 );
    this.sound[1].add( helper );
    this.audioLoader[1] = new THREE.AudioLoader() ;
    this.loadSound(this.audioLoader[1], './assets/Sounds/horse-galloping.ogg', this.sound[1], true, 0.2, true) ;

    this.sound[2]  = new THREE.PositionalAudio( this.audioListener );
    this.audioLoader[2] = new THREE.AudioLoader() ;
    this.loadSound(this.audioLoader[2], './assets/Sounds/HorseWhin.ogg', this.sound[2], false, 1, false) ;

    this.sound[3]  = new THREE.PositionalAudio( this.audioListener );
    this.audioLoader[3] = new THREE.AudioLoader() ;
    this.loadSound(this.audioLoader[3], './assets/Sounds/pick.ogg', this.sound[3], false, 0.25, false) ;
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
    for (const ThisAudio in this.sound)
      if (ThisAudio.isPlaying)
        ThisAudio.stop() ;

    /*if (this.sound2.isPlaying)
      this.sound2.stop() ;

    if (this.sound3.isPlaying)
      this.sound3.stop() ;*/
    }
  }

try
  {
  Globs.audioObj = new AudioObj() ;
  Globs.camera.add( Globs.audioObj.Listener );
  }
catch
  {
  console.log("No Audio Class !")  
  }


// Load The GltfModels -------------------------------------------------------
      
async function
LoadAsyncGltfObject(Path, Url)
  {
  const loader = new GLTFLoader().setPath( Path ) ;

  const GltfData = loader.loadAsync(Url) ; //GltfData.UserData.Url = Url ;
      
  return GltfData ;
  }

// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------

let LoadedThings = [] ;
let UrlArr = [] ;
let CallArr = [] ;
let UrlID = 0 ;

// Load The Menger
UrlArr.push({Name: 'MengerSpongeLev3', Type: 'glb'}) ;
CallArr.push(LoadAsyncGltfObject('./assets/Menger/', 'MengerSpongeLev3.glb')) ;

UrlArr.push({Name: 'Horse', Type: 'glb'}) ;
CallArr.push(LoadAsyncGltfObject('./assets/Rome/', 'Horse.glb')) ;

UrlArr.push({Name: 'LucyLow', Type: 'glb'}) ;
CallArr.push(LoadAsyncGltfObject('./assets/Lucy/', 'LucyLow.glb')) ;

UrlArr.push({Name: 'MengerSpongeLev3', Type: 'glb'}) ;
CallArr.push(LoadAsyncGltfObject('./assets/Menger/', 'MengerSpongeLev3.glb')) ;

UrlArr.push({Name: 'HintCard', Type: 'glb'}) ;
CallArr.push(LoadAsyncGltfObject('./assets/Soma/', 'HintCard.glb')) ;

// Load The Soma Parts
for (let t = 1 ; t < 8 ; t++)
  {
  UrlArr.push({Name: 'Soma0'+t, Type: 'glb'}) ;
  CallArr.push(LoadAsyncGltfObject('./assets/Soma/', 'Soma0'+t+'.glb')) ;
  }

// Wait For All Things To Be Loaded
LoadedThings = await Promise.all(CallArr);

// Now We Can Play With The Meshes -----------------------------------------------

// Param Explainer :
// DressObject(sceneID, LoadedThings[sceneID], Rota, Scale, Position, UserData = {}, Globs)

/*const MengerScale = 8 ; // Menger Is x {-1, 1} z {-1, 1} z {-1, 1}

for (let r = 0 ; r < 3 ; r++)
  {
for (let s = 0 ; s < 3 ; s++)
  {
for (let t = 0 ; t < 3 ; t++)
  {
  //if (r === 0 && s === 0 && t === 0) continue ; // First Block
  if (r === 1 && s === 0 && t === 1) continue ;
  if (r === 1 && s === 1 && t === 0) continue ;
  if (s === 1 && t === 1) continue ; // Mid 3 Blocks
  if (r === 1 && s === 1 && t === 2) continue ;
  if (r === 1 && s === 2 && t === 1) continue ;

  UrlID = 0 ;
  DressObject(UrlID, LoadedThings[UrlID], Turn0Deg, 
  new THREE.Vector3(MengerScale, MengerScale, MengerScale),  
  new THREE.Vector3(
    (r - 1) * MengerScale * 2, 
    (s + 0) * MengerScale * 2,  
    (t - 1) * MengerScale * 2),
  { ObjName : UrlArr[UrlID].Name, MathName : "A Sponge", Selectable : false }, Globs) ;
  }
  }
  }*/

UrlID = 1 ;
HorseObj =
DressObject(UrlID, LoadedThings[UrlID], Globs.Turn180Deg, 
new THREE.Vector3(1, 1, 1),
new THREE.Vector3( 0, 0.1, -6),
{ ObjName : UrlArr[UrlID].Name, 
  MathName : "A Horse", 
  Selectable : true,
  BBoxMin: new THREE.Vector3(-1.5, 0, -0.5), // Force BBox
  BBoxMax: new THREE.Vector3(1.25, 2, 0.5),
}) ;
HorseObj.add( Globs.audioObj.sound[1] ); // Add Gallop Sound To Horse

UrlID = 2 ;
const LucyObj = DressObject(UrlID, LoadedThings[UrlID], Globs.Turn180Deg, 
new THREE.Vector3(2.5, 2.5, 2.5),  
new THREE.Vector3( 0, 7.15, -12),
{ ObjName : UrlArr[UrlID].Name, MathName : "Lucy", Selectable : true }) ; 
//console.log("LucyObj",LucyObj) ;
// In The Future Find Out Why metalness is 1. Should we add an occlusion Map ?
LucyObj.children[1].children[0].children[0].material.metalness = 0 ;

/* // Produces Shader Error ! Why ?
LucyObj.children[1].children[0].children[0].material.metalness = 0.0 ;
LucyObj.children[1].children[0].children[0].material.roughness = 0.0 ;
LucyObj.children[1].children[0].children[0].material.transmission = 0.8;
LucyObj.children[1].children[0].children[0].material.ior = 1.5;
LucyObj.children[1].children[0].children[0].material.thickness = 0.01;*/

UrlID = 3 ;
DressObject(UrlID, LoadedThings[UrlID], Globs.Turn180Deg, 
new THREE.Vector3(32, 32, 32),  
new THREE.Vector3( 0, -0.15, 0),
{ ObjName : UrlArr[UrlID].Name, MathName : "A Small Sponge", Selectable : false }) ;

UrlID = 4 ;
HintCardObj = 
DressObject(UrlID, LoadedThings[UrlID], new THREE.Euler( 0, -0.25 * Globs.Pi, 0, Globs.RotationOrder ), 
new THREE.Vector3(2, 2, 2),  
new THREE.Vector3( 6, 2.5, -6), 
{ ObjName : UrlArr[UrlID].Name, MathName : "HintCard", Selectable : true }) ;

UrlID = 5 ;
LoadSomaPieces(UrlID, UrlArr, LoadedThings) ;

// ---------------------------------------------------------------------------

console.log("LoadedThings", LoadedThings) ;
console.log("NonClickableObjects", Globs.NonClickableObjects) ;

function
AnimateObject(ObjID)
  {
  const model = LoadedThings[ObjID].scene.children[0];
  const clip = LoadedThings[ObjID].animations[0];
    
  const mixer = new THREE.AnimationMixer(model);
  const action = mixer.clipAction(clip);
  action.play();
    
  model.tick = (delta) => mixer.update(delta);

  mixer.clipAction( clip ).play();
  }

//AnimateObject(0) ;

scene.add(Globs.ModelGroup) ;

// ---------------------------------------------------------------------------

console.log("navigator.xr", navigator.xr) ;
console.log("renderer.xr", Globs.renderer.xr) ;
console.log("scene", scene) ;
console.log("ModelGroup", Globs.ModelGroup) ;
console.log("SceneBBox : ", Globs.getObjectSize(Globs.ModelGroup));

// --------------------------------------------------------------------------