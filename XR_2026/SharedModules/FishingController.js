import * as THREE from 'three';

import { exports } from './tween.esm.js';

import { Globs } from 'Shared/Globs.js';

// Locomotion Stuff ---------------------------------------------------------
          
function 
locomotion(offset) 
  {
  // Do the teleport

  blinkerSphere.visible = true;
  blinkerSphere.material.opacity = 0;
      
  new exports.Tween(blinkerSphere.material)
    .to({opacity: 1}, 200)
    .easing(exports.Easing.Quadratic.Out)
    .onComplete(function () 
      {
      //Globs.renderer.xr.getCamera(XrCam).position.add(offset);

      // NB ! playerCapsule Is Now Part Of CameraGroup ! Please Adjust
      //Globs.playerCapsule.translate( offset );
      //Globs.CameraGroup.position.copy( Globs.playerCapsule.end );

      // Fade back
      new exports.Tween(blinkerSphere.material)
        .to({opacity: 0}, 200)
        .onComplete(() => blinkerSphere.visible = false)
        .start();
        })
    .start();
  }

// The Blinker Sphere ---------------------------------------------------------

const blinkerSphereGeometry = new THREE.SphereGeometry(0.3, 16, 16);
blinkerSphereGeometry.translate(0,0.3,0);
const blinkerSphereMaterial = new THREE.MeshBasicMaterial({
  side: THREE.BackSide,
  color: 0x000000,
  transparent: true
  });

const blinkerSphere = new THREE.Mesh( blinkerSphereGeometry, blinkerSphereMaterial );
blinkerSphere.rotation.set(Globs.HalfPi, 0, 0);
blinkerSphere.position.set(0, 0, -0.3);
blinkerSphere.visible = false;
//Globs.renderer.xr.getCamera(XrCam).add(blinkerSphere);
//Globs.CameraGroup.add(blinkerSphere);
blinkerSphereMaterial.renderOrder = -101;

// Utility Vectors  ---------------------------------------------------------

const GravityAccY = -9.8 ;
const g = new THREE.Vector3(0, GravityAccY, 0); // Downward Acc
const tempVec = new THREE.Vector3();
const tempVec1 = new THREE.Vector3();
const tempVecP = new THREE.Vector3();
const tempVecV = new THREE.Vector3();

let XrCam = new THREE.PerspectiveCamera() ;

// Guideline parabola function  ---------------------------------------------------------

function 
positionAtT(inVec, t, p, v, g) 
  {
  inVec.copy(p);
  inVec.addScaledVector(v, t);
  inVec.addScaledVector(g, 0.5*t**2);
      
  return inVec;
  }

// The guideline  ---------------------------------------------------------

const lineSegments = 10 ;
const DivByLineSeg = 1.0 / lineSegments ;

const lineGeometry = new THREE.BufferGeometry();
const lineGeometryVertices = new Float32Array((lineSegments + 1) * 3);
lineGeometryVertices.fill(0);
const lineGeometryColors = new Float32Array((lineSegments + 1) * 3);
lineGeometryColors.fill(0.5);
lineGeometry.setAttribute('position', new THREE.BufferAttribute(lineGeometryVertices, 3));
lineGeometry.setAttribute('color', new THREE.BufferAttribute(lineGeometryColors, 3));

const lineMaterial = new THREE.LineBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending });
const guideline = new THREE.Line( lineGeometry, lineMaterial );

// The light at the end of the line
const guideLight = new THREE.PointLight(0xffeeaa, 0, 2);

// The target on the ground
const guideSpriteTexture = new THREE.TextureLoader().load('./assets/target.png');
const guideSprite = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.3, 1, 1),
    new THREE.MeshBasicMaterial({
        map: guideSpriteTexture,
        blending: THREE.AdditiveBlending,
        color: 0x555555,
        transparent: true
    })
);
          
guideSprite.rotation.x = -Globs.HalfPi;

// Guiding Controller ----------------------------------------------------
          
let FishingController = null;

// Handle Select And Guiding Controller

function 
StartFishing(e) 
  { //console.log("StartFishing", this);
  // This is e.data an XRInputSource and  
  // if it has a hand and being handled by hand tracking so do nothing
                        
  /*if (e && e.data && e.data.hand) 
    {
    return;
    }*/

  const controller = this;

  FishingController = controller;
  guideLight.intensity = 1;
  controller.add(guideline);
      
  scene.add(guideSprite);
  }

function 
EndFishing() 
  {
  if (FishingController === this) 
    {	//console.log("EndFishing", this);

    // first work out vector from feet to cursor

    // feet position
    //const feetPos = Globs.renderer.xr.getCamera(XrCam).getWorldPosition(tempVec);
    const feetPos = Globs.CameraGroup.getWorldPosition(tempVec);
    feetPos.y = 0;

    // cursor position
    const p = FishingController.getWorldPosition(tempVecP);
    const v = FishingController.getWorldDirection(tempVecV);
    v.multiplyScalar(6);
    const t = (-v.y  + Math.sqrt(v.y**2 - 2 * p.y * GravityAccY)) / GravityAccY;
    const cursorPos = positionAtT(tempVec1, t, p, v, g);

    // Offset. We Had To Negate offset somwhere around Rev. 156 
    const offset = cursorPos.addScaledVector(feetPos, -1);

    // Do the locomotion. 
    locomotion(offset); 

    // clean up
    FishingController = null;
    guideLight.intensity = 0;
    this.remove(guideline);
        
    scene.remove(guideSprite);
    }
  }

function 
GoFishing() 
    {//console.log("Gone Fishing ...")
    // Controller start position
    const p = FishingController.getWorldPosition(tempVecP);

    // Set Vector V to the direction of the controller, at 1m/s
    const v = FishingController.getWorldDirection(tempVecV);

    // Scale the initial velocity to 6m/s
    v.multiplyScalar(6);

    // Time for tele ball to hit ground
    const t = (-v.y  + Math.sqrt(v.y**2 - 2 * p.y * GravityAccY)) / GravityAccY;

    const vertex = tempVec.set(0, 0, 0);
    
    const dt = t * DivByLineSeg ;
    let t2 = dt ; // t2 = i*t / lineSegments
    
    for (let i = 1; i <= lineSegments; i++) 
      {
      // set vertex to current position of the virtual ball at time t
      positionAtT(vertex, t2, p, v, g);
      FishingController.worldToLocal(vertex);
      vertex.toArray(lineGeometryVertices, i * 3);
        
      t2 += dt ;
      }
    
    guideline.geometry.attributes.position.needsUpdate = true;
    
    // Place the light and sprite near the end of the line
    positionAtT(guideLight.position, t * 0.98, p, v, g);
    positionAtT(guideSprite.position, t * 0.98, p, v, g);
    }
  
// --------------------------------------------------------------------------

export { FishingController, StartFishing, EndFishing, GoFishing } ;
