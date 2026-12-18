import * as THREE from 'three';

import { Globs } from 'Shared/Globs.js';

import { TestSomaOverlap, TestForSolved } from './SomaCube.js';

// Dont Erase Fishing Yet !
//import { FishingController, GoFishing } from './FishingController.js' ;

// -------------------------------------------------------
// Native Controller Events

function
InitController(TheCont)
  {
  TheCont.addEventListener('selectstart', onSelectStart);
  TheCont.addEventListener('selectend',   onSelectEnd);
  
  TheCont.addEventListener('squeezestart', onSqueezeStart);
  TheCont.addEventListener('squeezeend',   onSqueezeEnd);  
  }

// --------------------------------------------------------------------------
// --------------------------------------------------------------------------
// Controller Select Start/End Events

function 
onSelectStart( event ) 
  {//console.log("onSelectStart begin : ", this) ;
  const controller = event.target ;  

  const intersections = getIntersections( controller ) ;

  if ( intersections.length > 0 )  // We Intersect An Object
    {
    const intersection = intersections[ 0 ];

    const TheObj = intersection.object;
    const HitPos = TheObj.position.clone();

    if (TheObj.userData.Platemesh === true) // Need To Turn Intro PlateMesh Off Here !
      {
      TheObj.visible = false ;
      TheObj.material.opacity = 0.0 ;
      Globs.LastSelObj = null ;
      return ;
      }
        
    if (Globs.LastSelObj !== null) 
      {//console.log("onSelectStart", TheObj) ;
      // This Objec Has Been Marked For Grabs
      if (TheObj.userData.Helper.visible === true)
        {   
         Globs.LastSelObjPos.copy(Globs.LastSelObj.position)  ;

        // Attach Grabbed Object To Controller
        controller.attach( TheObj );
        }
      else
        {
        DeSelectObject(Globs.LastSelObj) ;
        }
      
      if (Globs.LastSelObj !== null) // Remove Name Tag while draggin
        Globs.LastSelObj.remove(Globs.NameTagConsolePlane.Plane) ;

      Globs.LastSelObj = null ; // No Selected Object While Draggin
      }
    
    controller.userData.GrabbedObj = TheObj;
    controller.userData.ObjPos = HitPos;
    
    const line = controller.getObjectByName( 'line' );
    line.scale.z = intersection.distance;
    }
  else // We Don't Intersect Any Object
    {
    if (Globs.LastSelObj !== null) 
      {
      DeSelectObject(Globs.LastSelObj) ;
      }
      
    Globs.LastSelObj = null ;
    }
  }
  
// -------------------------------------------------------------------------  

function 
onSelectEnd( event ) 
  {
  const controller = event.target;

  if ( controller.userData.GrabbedObj !== undefined ) // We Are Grabbing An Object
    {
    Globs.LastSelObj = controller.userData.GrabbedObj;
     
    if (Globs.LastSelObj !== null) 
      {
      DeSelectObject(Globs.LastSelObj) ;
      }

    // Detach Grabbed Object From Controller And Give It Back To Threejs
    Globs.ModelGroup.attach( Globs.LastSelObj ) ;
      
    SelectObject(Globs.LastSelObj) ;

    if (Globs.LastSelObj.userData.SpecialObjects === true) // Soma Changed
      {
      Globs.SnapPosition(Globs.LastSelObj) ;
      Globs.SnapRotation(Globs.LastSelObj) ;

      if (TestSomaOverlap(Globs.LastSelObj))
        Globs.LastSelObj.position.copy(Globs.LastSelObjPos)  ;
      }

    if (TestForSolved()) console.log("Solved !") ;
      
    console.log("controller.userData.ObjPos", controller.userData.ObjPos) ;
    console.log("object.position", Globs.LastSelObj.position) ;

    const MovedDist = Globs.LastSelObj.position.distanceToSquared( controller.userData.ObjPos );
    if (MovedDist > 0)
      Globs.LastSelObj.remove(Globs.NameTagConsolePlane.Plane) ; // Remove Name Tag
      
    controller.userData.GrabbedObj = undefined;
    }
  }
  
// -------------------------------------------------------------------------
// Squeeze Events

function 
onSqueezeStart( event ) 
  {
  const controller = event.target ;
  Globs.Squeezing = true ;

  // Move Grabbed Object Along Controller z-axis
  if ( controller.userData.GrabbedObj !== undefined ) 
    { 
    let xv = new THREE.Vector3() ;
    let yv = new THREE.Vector3() ;
    let zv = new THREE.Vector3() ;

    controller.children[0].matrix.extractBasis(xv, yv, zv) ;
    controller.userData.GrabbedObj.position.add( zv.multiplyScalar(0.2 * Globs.GlobalScale) );
    }
  }
  
// -------------------------------------------------------------------------  

function 
onSqueezeEnd( event ) 
  {
  const controller = event.target ;
  Globs.Squeezing = false ;
  
  Globs.NameTagConsolePlane.Plane.lookAt(Globs.CameraGroup.position) ;
  }

// --------------------------------------------------------------------------
// --------------------------------------------------------------------------

function
SelectObject(TheObj)
  {//console.log("SelectObject()",TheObj);
  Globs.LastSelObj = TheObj ;

  if (TheObj.userData.Platemesh === true)
    {console.log("TheObj",TheObj);
    TheObj.visible = false ;
    TheObj.material.opacity = 0.0 ; // NB ! We Should Delete Object Properly !
    TheObj.scale.set(0, 0, 0) ;
    TheObj.dispose() ;
    Globs.LastSelObj = null ;
    return ;
    }

  TheObj.userData.Helper.visible = true ;
  TheObj.material.opacity = Globs.BBoxOpacity ;

  Globs.audioObj.sound[3].play() ;
      
  // Align object With X-Z Plane
  //const Yrot = TheObj.rotation.y ;
  //const EulerAngle = new THREE.Euler( 0, Yrot, 0, Globs.RotationOrder );
  //TheObj.setRotationFromEuler(EulerAngle) ;

  //let BaseO = TheObj.userData.BaseOrient ;
  //TheObj.setRotationFromQuaternion(BaseO) ;
  
  Globs.NameTagConsolePlane.Plane.position.setY(TheObj.geometry.boundingBox.max.y) ;
  Globs.NameTagConsolePlane.ONwriteText(TheObj) ; // Write The Object Name On NameTag
  //console.log("TheObj.geometry.boundingBox",TheObj.geometry.boundingBox);
      
  //TheObj.add(Globs.NameTagConsolePlane.Plane) ;

  const NameTagObj = Globs.NameTagConsolePlane.Plane ; //console.log("NameTagObj",NameTagObj);

  // 1. Ensure the parent's world matrix is up to date
  TheObj.updateWorldMatrix(true, false);

  // 2. Define your target position in world space
  // (e.g., placing the child on top of a parent with height 2)
  const parentBox = new THREE.Box3().setFromObject(TheObj);
  const childBox = new THREE.Box3().setFromObject(NameTagObj);
  const childHeight = childBox.max.y - childBox.min.y;

  const targetWorldPos = new THREE.Vector3(
  parentBox.getCenter(new THREE.Vector3()).x,
  parentBox.max.y + 2,//(childHeight / 2), // World Y right on top of parent
  parentBox.getCenter(new THREE.Vector3()).z
  );

  // 3. Invert the parent's world matrix and transform the world point to local space
  const inverseParentMatrix = TheObj.matrixWorld.clone().invert();
  const targetLocalPos = targetWorldPos.clone().applyMatrix4(inverseParentMatrix);

  // 4. Attach the child and set its local position
  TheObj.add(NameTagObj);
  //NameTagObj.position.copy(targetLocalPos);

  Globs.NameTagConsolePlane.Plane.lookAt(Globs.CameraGroup.position) ;
  }

function
DeSelectObject(TheObj)
  {//console.log("DeSelectObject()",TheObj);
  TheObj.userData.Helper.visible = false ;
  TheObj.material.opacity = 0.0 ;
      
  TheObj.remove(Globs.NameTagConsolePlane?.Plane) ;
          
  // If We Rotated During Selection Set New Rotation As BaseOrient
  //const Q1 = new THREE.Quaternion() ;
  //Globs.LastSelObj.getWorldQuaternion(Q1) ;
  //Globs.LastSelObj.userData.BaseOrient = Q1 ;
  }
  
// -------------------------------------------------------------------------  
// Get Intersections Between Object And Controller  
// -------------------------------------------------------------------------  

// Helper Matrix
const RotMatrix = new THREE.Matrix4();

let raycaster3D = new THREE.Raycaster() ;

function 
getIntersections( controller ) 
  {
  // controller is a ThreeJS Object3D !
  // Get world transform of the controller. 
  // If the Object3D has no parent, then it's identical to the local transformation matrix.
  const WorldMatrix = controller.matrixWorld ;

  // Extracts the Rotation component of WorldMatrix
  // into RotMatrix's rotation component. 
  RotMatrix.identity().extractRotation( WorldMatrix );

  // Sets this vector to the Position elements of WorldMatrix. 
  raycaster3D.ray.origin.setFromMatrixPosition( WorldMatrix );
      
  // Multiplies this vector (with an implicit 1 in the 4th dimension) and
  // RotMatrix, and divide by perspective. 
  raycaster3D.ray.direction.set( 0, 0, -1 ).applyMatrix4( RotMatrix );

  const Hitters = raycaster3D.intersectObjects( Globs.ModelGroup.children, false );

  if (Hitters.length <= 0) return [] ; 

  for (const DontTouch of Globs.NonClickableObjects)
    if (Hitters[0].object.uuid === DontTouch.uuid)
      return [] ;

  return Hitters ;
  }
      
// -------------------------------------------------------------------------------------------   
export { InitController, 
  onSelectStart, onSelectEnd, SelectObject, DeSelectObject } ;
// -------------------------------------------------------------------------------------------   