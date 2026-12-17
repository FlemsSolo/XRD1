import * as THREE from 'three';

import { Globs } from 'Shared/Globs.js';

import { DressObject } from 'Shared/DressObject.js';

//-- Handle The Soma Cube

const SomaSolvedPos = [] ;
SomaSolvedPos[0] =  new THREE.Vector3( 0,  0,  0) ; // Base Obj
SomaSolvedPos[1] =  new THREE.Vector3( 0, -1, -1) ;
SomaSolvedPos[2] =  new THREE.Vector3( 1, -1,  0) ;
SomaSolvedPos[3] =  new THREE.Vector3( 0,  1, -1) ;
SomaSolvedPos[4] =  new THREE.Vector3( 1, -1, -2) ;
SomaSolvedPos[5] =  new THREE.Vector3( 2,  1,  0) ;
SomaSolvedPos[6] =  new THREE.Vector3( 2,  0, -2) ;

const SomaCenter = [] ;
SomaCenter[0] = [[0, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0,-1]] ;
SomaCenter[1] = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 0, -1] ] ;
SomaCenter[2] = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 1, -1]] ;
SomaCenter[3] = [[0, 0, 0], [1, 0, 0], [0, 0, -1]] ;
SomaCenter[4] = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [-1, 1, 0] ] ;
SomaCenter[5] = [[0, 0, 0], [-1, 0, 0], [0, -1, 0], [0, 0, -1] ] ;
SomaCenter[6] = [[0, 0, 0], [0, 0, 1], [0, 1, 0], [-1, 1, 0] ] ;

const SomaCenterVec = [] ;
for (let t = 0 ; t < 7 ; t++)
  {
  SomaCenterVec[t] = [] ;
  for (let s = 0 ; s < SomaCenter[t].length ; s++)
    {
    SomaCenterVec[t][s] = new THREE.Vector3(
    SomaCenter[t][s][0] * .2 * 2, 
    SomaCenter[t][s][1] * .2 * 2, 
    SomaCenter[t][s][2] * .2 * 2) ;
    }
  }

const SomaGroup = new THREE.Group() ;
const SomaObjects = [] ;

let SomaSolved = false ;

// The Somas
  
// Box Center Sphere
const Sgeometry = new THREE.SphereGeometry( 0.1, 32, 16 );
const Smaterial = new THREE.MeshBasicMaterial( { color: 0xffff00 } );
const Ssphere = new THREE.Mesh( Sgeometry, Smaterial );

function
LoadSomaPieces(UrlIDBase, UrlArr, LoadedGLTF)
  {
  for (let t = 0 ; t < 7 ; t++)
    {
    let UrlID = UrlIDBase + t ;
    const TheSoma =
    DressObject(UrlID, LoadedGLTF[UrlID], Globs.Turn0Deg, 
      new THREE.Vector3(.2, .2, .2),  
      new THREE.Vector3( 2 * ((t+1) % 4) - 3, 2 * Math.floor((t+1) / 4) + 1, -2),
      { ObjName : UrlArr[UrlID].Name, MathName : "Soma 0"+t, Selectable : true, 
        SpecialObjects : true, SomaID : t }
      ) ;

    Globs.SnapPosition(TheSoma) ;

    /* Debug Object Overlap
    // Make Somas Transparent
    TheSoma.children[1].children[0].children[0].material.opacity = 0.75 ;
    TheSoma.children[1].children[0].children[0].material.transparent = true;

    const CenterLen = SomaCenter[t].length ;
    for (let s = 0 ; s < CenterLen ; s++)
      {
      const ClonedSph = Ssphere.clone() ;
      ClonedSph.position.copy(SomaCenterVec[t][s]) ;
      TheSoma.add(ClonedSph) ;
      }*/

    SomaObjects.push(TheSoma) ;
    }

// Force Solved Position
/*for (let t = 1 ; t < SomaObjects.length ; t++)
  {
  const SolvedBaseObjPos = SomaObjects[0].position.clone() ;
  SomaObjects[t].position.copy(SolvedBaseObjPos.add(SomaSolvedPos[t].clone().multiplyScalar(0.4))) ;
  }*/

//TestForSolved() ;

  }

// -------------------------------------------------------------------------------
// Test For Soma Overlap

function 
TestSomaOverlap(TheObj)
  {console.log("TSO Globs.LastSelObj)", Globs.LastSelObj) ;
  //console.log("TheObj.position)", TheObj.position) ;
  for (let t = 0 ; t < SomaObjects.length ; t++)
    {
    const OtherSoma = SomaObjects[t] ;

    if (TheObj.uuid === OtherSoma.uuid ) continue ;

    const SomaID = TheObj.userData.SomaID ;

    for (let s = 0 ; s < SomaCenterVec[SomaID].length ; s++)
      {
      const TheObjPos = TheObj.position.clone().add(SomaCenterVec[SomaID][s]) ;

      for (let r = 0 ; r < SomaCenterVec[t].length ; r++)
        {
        const SomaPos = OtherSoma.position.clone().add(SomaCenterVec[t][r]) ;
        //console.log("SomaPos", t, s, r, SomaPos, TheObjPos.distanceToSquared(SomaPos)) ;

        if (TheObjPos.distanceToSquared(SomaPos) < 0.001) return true ;
        }
      }
    } 
  return false ;
  }

// -------------------------------------------------------------------------------
// Test For Solved Soma Cube

function
TestForSolved()
  {
  let PosSum = 0 ;
  for (let t = 1 ; t < SomaObjects.length ; t++)
    {
    const BaseObjPos = SomaObjects[0].position.clone() ; 
    const TheObjPos = SomaObjects[t].position.clone().sub(BaseObjPos).divideScalar(0.4) ;
    const dist = TheObjPos.distanceTo(SomaSolvedPos[t]) ;
    if (dist < Globs.AlmostZero) PosSum += 1 ;
    else return false ; // If Just One Is Bigger Than Zero It Is Not Solved
    }

  SomaSolved = (PosSum === 6) ;

  if (SomaSolved)
    {
    const BaseObjPos = SomaObjects[0].position.clone() ; 
    for (let t = 0 ; t < SomaObjects.length ; t++)
      {
      SomaObjects[t].position.sub(BaseObjPos) ;

      SomaGroup.add(SomaObjects[t]) ;
      }
  
    const box = new THREE.Box3().setFromObject(SomaGroup) ;
    const center = box.getCenter(new THREE.Vector3())
    SomaGroup.position.sub(center);
    SomaGroup.position.copy(new THREE.Vector3(0,2,-3)) ;
    }

  return (SomaSolved) ;
  }

function
SetSomaSolved(val)
  {
  SomaSolved = val ;
  }

console.log("SomaObjects", SomaObjects) ;

// -------------------------------------------------------------------------   
export { SomaSolved, SetSomaSolved, SomaGroup, SomaObjects, LoadSomaPieces, TestSomaOverlap, TestForSolved } ;
// -------------------------------------------------------------------------   