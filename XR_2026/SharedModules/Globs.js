import * as THREE from 'three';

export let AvatarHeight = {height: 1.6} ;

class Globs
  {
  static AlmostZero =  1.0e-15 ; // Floting Point Zero

  static Pi = Math.PI ; // Math Constants
  static Pi2 = this.Pi * 2 ;
  static HalfPi = this.Pi / 2 ;
  static QuarterPi = this.Pi / 4 ;

  static Xaxis = new THREE.Vector3(1, 0, 0) ;
  static Yaxis = new THREE.Vector3(0, 1, 0) ;
  static Zaxis = new THREE.Vector3(0, 0, 1) ;
  
  static ZeroRot = new THREE.Euler( 0, 0, 0, Globs.RotationOrder ) ; 
  static Turn0Deg = new THREE.Euler( 0, 0, 0, Globs.RotationOrder ) ;
  static Turn45Deg = new THREE.Euler( 0, 0.25 * Globs.Pi, 0, Globs.RotationOrder ) ;
  static Turn90Deg = new THREE.Euler( 0, 0.5 * Globs.Pi, 0, Globs.RotationOrder ) ;
  static Turn180Deg = new THREE.Euler( 0, Globs.Pi, 0, Globs.RotationOrder ) ;

  static GlobalScale = 1.0 ; // Be A Giant Or An Ant Sized Avatar
  static sceneRadius = 500 * this.GlobalScale ; // How Big Is The World

  static ObjSpeed = (1 / 250) * this.GlobalScale ; // How Fast Do Selected Objects Move
  static ObjRotSpeed = 1 / 250 ; // In Radians
  static CamSpeed = (1 / 500) * this.GlobalScale ; // How Fast Does The CameraGroup Move
  static CamRotSpeed = 1 / 500 ; // In Radians

  static RotationOrder = 'YXZ' ; // We Should Use Quaternions Instead

  static AvatarHeight = 1.6 ; // How Big Is The Immersed Person
  static CGiniPos = new THREE.Vector3(0, 0, 0) ; // Where Does He Start
  static CGiniRot = this.Pi ; // In Which Compass Direction Does He Look (Rot Y.axis)
  
  static RotGroup = new THREE.Group() ; // Rotate Around Object Group

  static ModelGroup = new THREE.Group() ; // The Clickable Objects With BBox
   static NonClickableObjects = [] ; // Not Allowed To Select
  static mixers = [] ; // Animation Mixers

  static playerCapVisible = false ; // Visualize The Capsule For Display

  static camera = new THREE.PerspectiveCamera() ; // The Camera (Gets Hijacked By VR System !)
  static CameraGroup = new THREE.Group() ; // Our Camera Platform With The Capsule and Camera
  
  static LastSelObj = null ; // Is There A Seelected Object
  static LastSelObjPos = new THREE.Vector3() ; // Where To Spring Back Illigal Move

  static XR_Ctrl1 ;
  static XR_Ctrl2 ;
  static Squeezing = false ; // Controller Press. Used Across 2 Module Files

  static renderer ; // Used In Some Old Code. Look Into It ASAP

  static NameTagConsolePlane ; // Need To Span Multiple Module Files
  //static TPConsolePlane ; // Maybe Useful Later

  static BBoxOpacity ; // Make Object BBox Transparent On/Off
  static LineMatCol ; // Controller Line Hit Selection Color

  static audioObj ; // All The Sounds

// --------------------------------------------------------------------------------
// Reset Matrix On Object3D -------------------------------------------------------

function
static ApplyMatrix(Object3D)
  {
  Object3D.updateMatrix();
      
  //Object3D.geometry.applyMatrix4( Object3D.matrix );
  Object3D.applyMatrix4( Object3D.matrix );
      
  Object3D.position.set( 0, 0, 0 );
  Object3D.rotation.set( 0, 0, 0 );
  Object3D.scale.set( 1, 1, 1 );
      
  Object3D.updateMatrix(); 
  }

// -------------------------------------------------------------------------------
// Snap Position Of Special Object

static SnapPosition(TheObj)
  {
  const OldPos = TheObj.position.clone() ;
  const NewPos = new THREE.Vector3() ;

  const SnapFact = 0.4 ;

  NewPos.x = Math.round(OldPos.x / SnapFact) * SnapFact ;
  NewPos.y = Math.round(OldPos.y / SnapFact) * SnapFact ;
  NewPos.z = Math.round(OldPos.z / SnapFact) * SnapFact ;

  if (NewPos.y < 0) NewPos.y = 0 ;

  TheObj.position.copy(NewPos) ;

 //console.log("OldPos, NewPos", OldPos, NewPos) ;
 //console.log("TheObj", TheObj) ;
  }

// -------------------------------------------------------------------------------
// Snap Rotation Of Special Object

static SnapRotation(TheObj)
  {
  const OldEuler = new THREE.Euler().setFromQuaternion( TheObj.quaternion, this.RotationOrder, true )  ;
  const NewEuler = new THREE.Euler(0, 0, 0, this.RotationOrder) ;
  const NewQuat = new THREE.Quaternion() ;

  //if (OldEuler._x < 0) OldEuler._x += this.Pi ;
  //if (OldEuler._y < 0) OldEuler._y += this.Pi ;
  //if (OldEuler._z < 0) OldEuler._z += this.Pi ;

  const SnapRot = this.HalfPi ;

  //NewEuler._x = Math.round(OldEuler._x / SnapRot) * SnapRot ; // Math.round treats Neg Num
  //NewEuler._y = Math.round(OldEuler._y / SnapRot) * SnapRot ; // Diff : Math.round(5.5) = 6
  //NewEuler._z = Math.round(OldEuler._z / SnapRot) * SnapRot ; // Math.round(-5.5) = -5
  NewEuler._x = Math.sign(OldEuler._x) * Math.round(Math.abs(OldEuler._x / SnapRot)) * SnapRot ;
  NewEuler._y = Math.sign(OldEuler._y) * Math.round(Math.abs(OldEuler._y / SnapRot)) * SnapRot ;
  NewEuler._z = Math.sign(OldEuler._z) * Math.round(Math.abs(OldEuler._z / SnapRot)) * SnapRot ;

  NewQuat.setFromEuler( NewEuler, true )  ;
  TheObj.quaternion.copy(NewQuat);
  
  //console.log("OldEuler, NewEuler", OldEuler, NewEuler) ;
  //console.log("NewQuat", NewQuat) ;
  }

// -------------------------------------------------------------------------------
// Move Relative To The Object Local Frame

getObjForwardVector(TheObj) 
  {
  const objectDirection = new THREE.Vector3();

  TheObj.getWorldDirection( objectDirection ) ;
  objectDirection.y = 0 ;
  objectDirection.normalize() ;

  return objectDirection ;
  }

  // -------------------------------------------------------------------      
  // DumpObject Function 

  static dumpObject(obj, lines = [], isLast = true, prefix = '') 
    {
    const localPrefix = isLast ? '└─' : '├─';
        
    lines.push(`${prefix}${prefix ? localPrefix : ''}${obj.name || '*no-name*'} [${obj.type}]`);
      
    const newPrefix = prefix + (isLast ? '  ' : '│ ');
        
    const lastNdx = obj.children.length - 1;
        
    obj.children.forEach((child, ndx) => 
      {
      const isLast = ndx === lastNdx;
      this.dumpObject(child, lines, isLast, newPrefix); // Recursive Call
      });
        
    return lines;
    }

  // -------------------------------------------------------------------      
  // Compute Bounding Box Function 

  static ApplyBBox(ParentObj)
    {
    let BBox ;
        
    ParentObj.traverse(function ( child ) // Find All Meshes Under ParentObj
      {
      if ( child.isMesh ) 
        {
        // Computes the world-axis-aligned bounding box of an Object3D 
        //    (including its children), accounting to the object's, and 
        //    children's, world transforms. The function may result in a 
        //    larger box than strictly necessary. 
        //    BBox = new THREE.Box3().setFromObject(child) ;
        //        console.log(child.name, BBox.getSize(new THREE.Vector3()));
            
        child.updateMatrixWorld( true ) ;

        child.applyMatrix4( child.matrixWorld );

        const ChildGeo = child.geometry ;
            
        ChildGeo.computeBoundingBox();
            
        //child.localToWorld(ChildGeo.boundingBox) ; // Convert BBox To Global
        //child.worldToLocal(ChildGeo.boundingBox) ; // Convert BBox To Global
            
        if (BBox === undefined)
          {
          BBox = new THREE.Box3() ;     
          BBox.min = new THREE.Vector3().copy(ChildGeo.boundingBox.min) ;
          BBox.max = new THREE.Vector3().copy(ChildGeo.boundingBox.max) ;
          }
        else
          { // Get The Largest BBox
          if (ChildGeo.boundingBox.min.x < BBox.min.x) BBox.min.x = ChildGeo.boundingBox.min.x ;
          if (ChildGeo.boundingBox.min.y < BBox.min.y) BBox.min.y = ChildGeo.boundingBox.min.y ;
          if (ChildGeo.boundingBox.min.z < BBox.min.z) BBox.min.z = ChildGeo.boundingBox.min.z ;
          if (ChildGeo.boundingBox.max.x > BBox.max.x) BBox.max.x = ChildGeo.boundingBox.max.x ;
          if (ChildGeo.boundingBox.max.y > BBox.max.y) BBox.max.y = ChildGeo.boundingBox.max.y ;
          if (ChildGeo.boundingBox.max.z > BBox.max.z) BBox.max.z = ChildGeo.boundingBox.max.z ;
          }
          
        child.castShadow = true;
        child.receiveShadow = true;
        } // End Of IsMesh
      }); // End Of TheScene Traverse   

    return BBox ;
    }

  static getObjectSize(theObj)
    {
    let BBox3 = new THREE.Vector3 ;
    let sceneBBox = new THREE.Box3().setFromObject(theObj).getSize(BBox3) ;

    return BBox3 ;
    }

  // Move Forward Relative To Object
  static getForwardVector(Obj) 
    {
    const vecTmp = new THREE.Vector3 ;
    Obj.getWorldDirection( vecTmp ) ;
    vecTmp.y = 0 ;
    vecTmp.normalize() ;

    return vecTmp ;
    }
    
  // Move SideWays Relative To Object
  static getSideVector(Obj) 
    {
    const vecTmp = new THREE.Vector3 ;
    Obj.getWorldDirection( vecTmp ) ;
    vecTmp.y = 0 ;
    vecTmp.normalize() ;
    vecTmp.cross( Obj.up ) ;

    return vecTmp;
    }

  // Move Up Relative To Object
  static getUpVector(Obj) 
    {
    return Obj.up.clone() ;
    }

  } // End Of Class Globs

// -------------------------------------------------------------------------   
export { Globs } ;
