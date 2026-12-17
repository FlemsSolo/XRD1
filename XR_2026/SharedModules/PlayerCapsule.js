import * as THREE from 'three';

import { Capsule } from 'three/jsm/math/Capsule.js';

import { Globs } from 'Shared/Globs.js';

// PlayerCapsule Class ----------------------------------------------------------------
// Capsule Start Is Lesser  Y
// Capsule   End Is Highest Y

const vecTmp = new THREE.Vector3();

class PlayerCapsule
  {
  GRAVITY = -10 ;
  STEPS_PER_FRAME = 5 ;

  PCstartPos = new THREE.Vector3() ;
  PCendPos = new THREE.Vector3() ;
  playerVelocity = new THREE.Vector3(0, 0, 0) ;
  playerDirection = new THREE.Vector3(0, 0, 0) ;

  playerCapsGeo ;

  constructor(StartPos, EndPos, radius)
    {
    this.PCstartPos = StartPos ;
    this.PCendPos = EndPos ;

    // Start, End, Radius
    this.Capsule = 
      new Capsule(this.PCstartPos.clone(), this.PCendPos.clone(), radius) ;
    this.playerOnFloor = false ;

    this.clock = new THREE.Timer ; // new Clock() ;

    //-- Red Capsule Visual Helper --------------------------------------------------------
    const CapsH = 0.5 * (EndPos.y - StartPos.y) ;
    const geometry = new THREE.CapsuleGeometry(radius, CapsH, 6, 6, 4) ;
    const material = new THREE.MeshBasicMaterial( { color : 0xff0000, wireframe:true}) ;

    this.playerCapsGeo = new THREE.Mesh(geometry, material) ;
    this.playerCapsGeo.name = "playerCapsGeo" ;
    this.playerCapsGeo.position.set( 0, Globs.AvatarHeight-0.5*CapsH-radius, -1 ) ;
    this.playerCapsGeo.visible = Globs.playerCapVisible ;
    }

  get start() { return this.Capsule.start ; }
  get end() { return this.Capsule.end ; }

  setCapsule(startPos, endPos, radius) { this.Capsule.set(startPos, endPos, radius) }

  translate(transObj) { this.Capsule.translate( transObj ) }
  
  // -------------------------------------------------------------------------------
  // Player Collision With World ( rafCallBack )

  updatePlayer( deltaTime ) 
    {
    let damping = Math.exp( -4 * deltaTime ) - 1; 
    
    if ( ! this.playerOnFloor ) 
      {
      this.playerVelocity.y += this.GRAVITY * deltaTime; // Apply Gravity To PlayerVelocity

      // small air resistance
      damping *= 0.1;
      }

    this.playerVelocity.addScaledVector( this.playerVelocity, damping ); 

    const deltaPosition = 
      this.playerVelocity.clone().multiplyScalar( deltaTime ); //console.log(deltaPosition) ;

    //this.translate( deltaPosition );
    //Globs.CameraGroup.position.copy( this.Capsule.end );

    this.playerCollisions();
    }

  teleportPlayerIfOob() 
    {
    //if ( Globs.CameraGroup.position.y <= -1 ) 
    if ( this.Capsule.start.y < 0 ) 
      {//console.log("PCstartPos", this.PCstartPos)
      //this.Capsule.start.copy( this.PCstartPos );
      //this.Capsule.end.copy( this.PCendPos);
      //this.Capsule.radius = this.Capsule.radius;

      //this.setCapsule(this.PCstartPos, this.PCendPos, this.Capsule.radius) ; console.log(PlayerCapsule) ;

      //this.translate( new THREE.Vector3(0, 10, 0) ) ; 

      //Globs.CameraGroup.position.copy( this.Capsule.end );

      //console.log(this.playerVelocity) ;
      }
    }

// --------------------------------------------------------------------------
// --- Entry Point ---------------------------------------------------

  PlayerCollideCallBack(timestamp, frame, delta)
    {
    // We look for collisions in substeps to mitigate the risk of
    // an object traversing another too quickly for detection.
    
    const deltaTime = 0.05 ;//Math.min( 0.05, delta ) / this.STEPS_PER_FRAME;

    for ( let i = 0; i < this.STEPS_PER_FRAME; i ++ ) 
      {
      this.updatePlayer( deltaTime );
    
      this.teleportPlayerIfOob();
      }
    }

// --------------------------------------------------------------------------

  playerCollisions() 
    {
  /*  if (this.Capsule.end < 0)
      {
      this.Capsule.translate( new THREE.Vector3(0, 0.1, 0) );
      this.playerVelocity.copy( new THREE.Vector3(0, 0, 0) );
      Globs.CameraGroup.position.copy( this.Capsule.start );
      this.playerOnFloor = true ;
      return ;
      }
  */

    const result = null;
    //const result = Globs.worldOctree?.capsuleIntersect( this.Capsule );

    this.playerOnFloor = false;

    if ( result ) 
      {
			// determine if the surface we bumped into 
			// is something we can stand on

			const ResNorm = result.normal ;

			// allow slopes up to ~81° (cos^-1(0.15)) but ignore sheer vertical walls
      this.playerOnFloor = ResNorm.y >= 0.15; 

      if ( ! this.playerOnFloor ) 
        {
        this.playerVelocity
          .addScaledVector( ResNorm, - ResNorm.dot( this.playerVelocity ) );
        }

      if ( result.depth >= 1e-10 ) 
        {
        // Translate Adds Incremental Vector To Start And End
        this.translate( ResNorm.multiplyScalar( result.depth ) ); 
        console.log("playerCollisions(): result2", result);
        Globs.CameraGroup.position.copy( this.Capsule.end );
        }
      }
    }
  } // End Of class PlayerCapsule

// --------------------------------------------------------------------------

export { PlayerCapsule };

// --------------------------------------------------------------------------