import * as THREE from 'three';

import { Globs } from 'Shared/Globs.js';

import { TestSomaOverlap, TestForSolved } from 'Shared/SomaCube.js';

import { SelectObject, DeSelectObject } 
  from 'Shared/HandleNativeControllerInput.js' ;

const keyStates = {};

// -------------------------------------------------------
// Native Pointer & Mouse Events

// -------------------------------------------------------------------------------
// Navigate Outside WebXR

let mouse = new THREE.Vector2() ;
let raycaster2D = new THREE.Raycaster() ;
let intersections = [] ;

function
EventListeners(State)
  {console.log("State", State) ;
  if (State === "Add")
    {
    document.addEventListener( 'keydown', HandleKeyDown);
	  document.addEventListener( 'keyup',   HandleKeyUp);

    document.addEventListener("pointerdown",      HandlePointerDown );
    document.addEventListener("pointerup",        HandlePointerUp );
    document.addEventListener("pointermove",      HandlePointerMove ) ;
    document.addEventListener("wheel",            HandleWheel);
    document.addEventListener("visibilitychange", HandleVisibilityChange );  

    window.addEventListener('resize', onWindowResize, false);

    setTimeout( () => { onWindowResize(); }, 1000) ;
    }
  else
    {
    document.removeEventListener( 'keydown', HandleKeyDown);
	  document.removeEventListener( 'keyup',   HandleKeyUp);

    document.removeEventListener( 'pointerdown',      HandlePointerDown );
    document.removeEventListener( 'pointerup',        HandlePointerUp );
    document.removeEventListener( 'pointermove',      HandlePointerMove ) ;
    document.removeEventListener( 'wheel',            HandleWheel);
    document.removeEventListener( 'visibilitychange', HandleVisibilityChange );  // End Of visibilitychange

    window.removeEventListener('resize', onWindowResize);
    }
  }

function
IntersectPointer2D(event)
  {
  mouse.x = ( event.clientX / window.innerWidth ) * 2 - 1;
  mouse.y = - ( event.clientY / window.innerHeight ) * 2 + 1;

  raycaster2D.setFromCamera( mouse, Globs.camera );

  const Hitters = 
    raycaster2D.intersectObjects( Globs.ModelGroup.children, false ) ;

  if (Hitters.length <= 0) return [] ;

  for (const DontTouch of Globs.NonClickableObjects)
    if (Hitters[0].object.uuid === DontTouch.uuid)
      return [] ;

  return Hitters ;
  }

function
FilterKeys()
  {
  if ( keyStates[ 'KeyH' ] ) 
    {
    alert("You Pressed H for help");
    keyStates[ 'KeyH' ] = false ; // Firefox needs this !
    }
  }

function
HandleKeyDown(event)
  {
  //event.stopPropagation();
	keyStates[ event.code ] = true;
  }

function
HandleKeyUp(event)
  {
  //event.stopPropagation();
  FilterKeys() ;
	keyStates[ event.code ] = false;
  }

let PtrDwn = false ;
let PtrMove = false ;
let DwnOnSel = false ;
let MidDwn = false ;
let RotAroundObj = false ;

let PtrDwnX, PtrDwnY ;

let InitialCamPosi ;
let CamGroupParent ; // Parent Of The Camera

/*// Big Helper Sphere (Planet)
const GrpSphGeo = new THREE.SphereGeometry( 0.25, 16, 8 ) ;
const GrpSphMat = new THREE.MeshBasicMaterial(  {
    color: 0xffff88,
    wireframe : true
} ) ;
const GrpSphSph = new THREE.Mesh(GrpSphGeo, GrpSphMat) ;
Globs.RotGroup.add(GrpSphSph) ;

// Small Helper Sphere (Moon)
const GrpSphGeo2 = new THREE.SphereGeometry( 0.125, 16, 8 ) ;
const GrpSphMat2 = new THREE.MeshBasicMaterial(  {
    color: 0x88ff88,
    wireframe : true
} ) ;
const GrpSphSph2 = new THREE.Mesh(GrpSphGeo2, GrpSphMat2) ;
Globs.RotGroup.add(GrpSphSph2) ;
GrpSphSph2.position.set(1, 0, 0) ; // Place Away From Planet 1m On X-axis */

function
HandlePointerDown(event)
  {
  event.preventDefault();

  PtrDwn = true ;
  PtrMove = false ;
  DwnOnSel = false ;

  PtrDwnX = event.offsetX ;
  PtrDwnY = event.offsetY ;

  InitialCamPosi = new THREE.Vector3().copy(Globs.CameraGroup.position) ;

  if (event.button == 1) MidDwn = true ; // Click On MouseWheel (Logitech MX Master 2S)

  intersections = IntersectPointer2D(event) ;

  if ( intersections.length > 0 ) 
    {
    const intersection = intersections[ 0 ]; //console.log(intersection) ;

    if (Globs.LastSelObj !== null)
      {
      //console.log("Eq Test MDwn", (Globs.LastSelObj.uuid === intersection.object.uuid)) ;
      if (Globs.LastSelObj.uuid === intersection.object.uuid) 
        {
        DwnOnSel = true ; 

        Globs.LastSelObjPos.copy(Globs.LastSelObj.position)  ;
        }
      }
    } // console.log("DwnOnSel", DwnOnSel) ;
  else // No Click On Object
    {
    if (event.shiftKey && Globs.LastSelObj !== null) // Start Rotate Around Selected Object
      {//console.log("MD: Globs.CameraGroup",Globs.CameraGroup);
      RotAroundObj = true ; // We Are Rotating Around Selected Object
      CamGroupParent = Globs.CameraGroup.parent ; // Save Parent Of Camera
      Globs.LastSelObjPos.copy(Globs.LastSelObj.position)  ; // Save Posi Of Selected Object

      const ObjWorldPosi = new THREE.Vector3() ;
      Globs.LastSelObj.getWorldPosition(ObjWorldPosi); // Get World Posi Of Selected Obj
      const CamWorldPosi = new THREE.Vector3() ;
      Globs.CameraGroup.getWorldPosition(CamWorldPosi); // Get World Posi Of Camera Grp
      
      const ObjDistVec = CamWorldPosi.sub(ObjWorldPosi) ; // Dir Vector To Camera Grp
      const ObjCamAngle = Math.atan2(ObjDistVec.z, ObjDistVec.x) ; // Rot Angle In x/z plane

      // Place Camera Grp In World Space
      Globs.CameraGroup.matrixWorld.
        decompose( Globs.CameraGroup.position, Globs.CameraGroup.quaternion, Globs.CameraGroup.scale );
      
      // Set Camera Grp Free In World Space
      CamGroupParent.remove(Globs.CameraGroup) ;
      // Attach Camera Grp To RotGrp
      Globs.RotGroup.add(Globs.CameraGroup) ;console.log("MD: Globs.RotGroup", Globs.RotGroup);
      // Place Rot Grp At Selected Object Position
      Globs.RotGroup.position.copy(Globs.LastSelObjPos)  ;
      // Place Away From Center At ObjDistVec Position
      Globs.CameraGroup.position.copy(ObjDistVec) ;
      Globs.RotGroup.rotation.x = 0 ;
      Globs.RotGroup.rotation.y = 0 ;

      return ;
      }

    }

  if (Globs.LastSelObj !== null) // Remove Name Tag On Selected Object
    Globs.LastSelObj.remove(Globs.NameTagConsolePlane?.Plane) ;
  
  //await document.body.requestPointerLock();
  }

function
HandlePointerMove(event)
  {
  event.preventDefault();
  const MovX = event.movementX ;
  const MovY = event.movementY ;

  if ( PtrDwn === true ) 
  //  if ( document.pointerLockElement === document.body ) 
    {
    const quaternionX = new THREE.Quaternion();
    const quaternionY = new THREE.Quaternion();

    if (MidDwn === true) // Just Rotate Camera Group On Middle Mouse Down
      {
      let RotSpeedX = MovX * Globs.CamRotSpeed ;
      let RotSpeedY = MovY * Globs.CamRotSpeed ;
     
      quaternionX.setFromAxisAngle( Globs.Yaxis, RotSpeedX );
      quaternionX.normalize() ;
      quaternionY.setFromAxisAngle( Globs.Xaxis, RotSpeedY );
      quaternionY.normalize() ;

      if (event.shiftKey)
        Globs.CameraGroup.rotation.z -= RotSpeedX ;
      else
        {
        Globs.CameraGroup.quaternion.multiply( quaternionX ) ;
        Globs.camera.quaternion.multiply( quaternionY ) ;
        }
      return ;
      }

    //const LastSelObj = Globs.LastSelObj ;

    if (DwnOnSel === false) // NOT MouseDown On Selected Object
      {
      // Move Object

      if (Globs.LastSelObj !== null) // Rotate Selected Object
        {
        let RotSpeedX = MovX * Globs.ObjRotSpeed ;
        let RotSpeedY = MovY * Globs.ObjRotSpeed ;

        if (Globs.LastSelObj.userData.SpecialObjects === true) // Soma Selected
          {//console.log("TravDist",Math.abs(event.offsetX - PtrDwnX));
          if (Math.abs(event.offsetX - PtrDwnX) > 20)
          {
          //RotSpeedX = Math.sign(MovX) * Globs.HalfPi ;
          PtrDwnX = event.offsetX ;
          }
          if (Math.abs(event.offsetY - PtrDwnY) > 20)
          {
          //RotSpeedY = Math.sign(MovY) * Globs.HalfPi ;
          PtrDwnY = event.offsetY ;
          }
          }

        quaternionX.setFromAxisAngle( Globs.Yaxis, RotSpeedX );
        quaternionX.normalize() ;
        quaternionY.setFromAxisAngle( Globs.Xaxis, RotSpeedY );
        quaternionY.normalize() ;

        if (RotAroundObj === true) // Rotate Camera Grp Around Selected Object
          {
          Globs.RotGroup.rotation.y += RotSpeedX ;
          Globs.RotGroup.rotation.x += RotSpeedY ;
          return ;
          }
        else // Rotate Selected Object
          {
          Globs.LastSelObj.quaternion.multiply( quaternionX ) ;
          Globs.LastSelObj.quaternion.multiply( quaternionY ) ;
          }
        }
      else // Move CameraGroup X and/or Y In CameraGroup Space
        {
        Globs.CameraGroup.position.add( Globs.getSideVector(Globs.CameraGroup)
          .multiplyScalar( -MovX * Globs.CamSpeed) );
        Globs.CameraGroup.position.add( Globs.getUpVector(Globs.CameraGroup)
          .multiplyScalar( -MovY * Globs.CamSpeed) );
        }
      }
    else  // DwnOnSel === true : MouseDown On Selected Object
      {
      /* Find Out How To Convert CameraGroup Space To Nearest world x-y-z-axes
      if (Globs.LastSelObj.userData.SpecialObjects === true) // Move Selected Object In World (Soma) Space
        {
        if (event.shiftKey) 
          {
          Globs.LastSelObj.position.add(Globs.Zaxis.clone().multiplyScalar( -MovX * Globs.ObjSpeed )) ;
          }
        else
          {
          Globs.LastSelObj.position.add(Globs.Xaxis.clone().multiplyScalar( MovX * Globs.ObjSpeed )) ;
          Globs.LastSelObj.position.add(Globs.Yaxis.clone().multiplyScalar( -MovY * Globs.ObjSpeed )) ;
          }
        }
      else  // Move Selected Object In Camera Grp Space
        {*/
        if (event.shiftKey)
          {
          const ForwardVec = Globs.getForwardVector(Globs.CameraGroup) ;

          Globs.LastSelObj.position.add(ForwardVec.multiplyScalar( -MovX * Globs.ObjSpeed )) ;
          }
        else
          {
          const SideVec = Globs.getSideVector(Globs.CameraGroup) ;
          const UpVec = Globs.getUpVector(Globs.CameraGroup) ;

          Globs.LastSelObj.position.add(SideVec.multiplyScalar( -MovX * Globs.ObjSpeed )) ;
          Globs.LastSelObj.position.add(UpVec.multiplyScalar( -MovY * Globs.ObjSpeed )) ;
          }
        //}
      }

    PtrMove = true ; 
    } // End Of (PtrDwn === true)
  }

function
HandlePointerUp(event)
  {
  event.preventDefault();

  PtrDwn = false ;
  MidDwn = false ;
  DwnOnSel = false ;

  //if ( event.button == 2) // Escape But
  //  document.exitPointerLock() ;

  if (RotAroundObj === true) // Stop Rotating Camera Grp Around Selected Object
    {//console.log("MU: Globs.CameraGroup",Globs.CameraGroup);
    // Place Camera Grp In World Space
    Globs.CameraGroup.matrixWorld.
      decompose( Globs.CameraGroup.position, Globs.CameraGroup.quaternion, Globs.CameraGroup.scale );

    Globs.CameraGroup.removeFromParent() ; // Remove Camera Grp From Rot Grp
    CamGroupParent.add(Globs.CameraGroup); // Attach Cam Grp To Old Parent
    //Globs.CameraGroup.position.add(Globs.camera.position) ;

    RotAroundObj = false ;

    return ;
    }

  if (PtrMove === false) // Click WithOut Moving
    {
    intersections = IntersectPointer2D(event) ;

    if ( intersections.length > 0 ) 
      {
      const intersection = intersections[ 0 ]; 

      // If We Are Not Allowed To Touch Return
      for (const DontTouch of Globs.NonClickableObjects)
        if (intersection.object.uuid === DontTouch.uuid)
          {console.log("Forbidden Exiting !")
          PtrMove = false ;
          return ;
          }

      if (Globs.LastSelObj !== null)
        {
        DeSelectObject(Globs.LastSelObj) ;

        if (Globs.LastSelObj.uuid !== intersection.object.uuid) //console.log(intersection.object) ;
          {
          SelectObject(intersection.object) ;
          }
        else
          Globs.LastSelObj = null ;
        }
      else // We Clicked On New Object
        {
        SelectObject(intersection.object) ;
        }
      }
    else  // No Object On Pointer Up Position
      if (Globs.LastSelObj !== null) 
        {
        DeSelectObject(Globs.LastSelObj) ;
        Globs.LastSelObj = null ;
        }
    }
  else // We Moved During MouseDown
    {
    if (Globs.LastSelObj !== null)
      {
      if (Globs.LastSelObj.userData.SpecialObjects === true) // Soma Changed
        {
        //console.log("LastSelObj", Globs.LastSelObj) ;

        Globs.SnapPosition(Globs.LastSelObj) ;
        Globs.SnapRotation(Globs.LastSelObj) ;

        if (TestSomaOverlap(Globs.LastSelObj))
          Globs.LastSelObj.position.copy(Globs.LastSelObjPos)  ;

        if (TestForSolved()) 
          {
          console.log("Solved !") ;
          }
        }
      }
    }

  PtrMove = false ;
  }

function
HandleWheel(event) // Center Mouse Wheel
  {
  const scale = event.deltaY * 0.01 * Globs.GlobalScale ;

  if (DwnOnSel === false)
    {
    Globs.CameraGroup.position.add( Globs
        .getForwardVector(Globs.CameraGroup).multiplyScalar( scale ) );
    }
  else
    {
    if (Globs.LastSelObj !== null)
      Globs.LastSelObj.position
        .add(Globs
          .getForwardVector(Globs.CameraGroup).multiplyScalar( scale )) ;
    }

  if (event.deltaX != 0)
    {
    Globs.CameraGroup.position.copy( Globs
        .getUpVector(Globs.CameraGroup).multiplyScalar( event.deltaX * Globs.CamSpeed * 2) );
    }
  }

function
HandleVisibilityChange(event)
  {console.log("document.visibilityState : ", document.visibilityState) ;
  /*if (document.visibilityState === 'visible') 
    { // Dont Change On Reappear
    //Globs.CameraGroup.rotation.y = Globs.Pi ; 
    //Globs.CameraGroup.rotation.x = 0 ;
    }
  else if (document.visibilityState === 'hidden') 
    {
    }
*/
  }

//--------------------------------------------------------------------------

function 
onWindowResize() 
  {
  const w = window.innerWidth;
  const h = window.innerHeight;
  Globs.camera.aspect = w / h;
  Globs.camera.updateProjectionMatrix();
  Globs.renderer.setSize(w, h);
  }

// -------------------------------------------------------------------------   
export { EventListeners, onWindowResize } ;
// -------------------------------------------------------------------------